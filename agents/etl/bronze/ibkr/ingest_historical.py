#!/usr/bin/env python3
"""
IBKR Historical Bars Ingestion Pipeline
Fetches daily/1-hour bars from TWS API and stores in bronze.ibkr_historical_bars
"""

import os
import sys
import logging
from datetime import datetime

sys.path.insert(0, os.path.expanduser('~/trading-platform/agents/etl/shared/scripts'))

from dotenv import load_dotenv
from ib_insync import IB, Stock, util

import psycopg2
from psycopg2.extras import execute_values

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
logger = logging.getLogger('ibkr_historical')

ENV_PATH = os.path.expanduser('~/.hermes/profiles/etl-manager/env/etl.env')
load_dotenv(ENV_PATH)

DB_HOST = os.environ['DB_HOST']
DB_PORT = int(os.environ.get('DB_PORT', 5432))
DB_USER = os.environ['DB_USER']
DB_PASSWORD = os.environ['DB_PASSWORD']
DB_NAME = os.environ['DB_NAME']

IBKR_PORT = int(os.environ.get('IBKR_LOCAL_TUNNEL_PORT', 14002))

BAR_SIZE = '1 hour'
DURATION = '5 D'
WHAT_TO_SHOW = 'TRADES'
USE_RTH = True


def get_db_conn():
    return psycopg2.connect(
        host=DB_HOST, port=DB_PORT, user=DB_USER,
        password=DB_PASSWORD, dbname=DB_NAME, sslmode='require'
    )


def ingest_historical():
    ib = IB()
    try:
        ib.connect('127.0.0.1', IBKR_PORT, clientId=102, timeout=15)
        logger.info(f"Connected to IBKR, server version {ib.client.serverVersion()}")
    except Exception as e:
        logger.error(f"Connection failed: {e}")
        return

    conn = get_db_conn()
    cur = conn.cursor()

    cur.execute("SELECT con_id, symbol, sec_type, exchange, currency FROM bronze.ibkr_contracts WHERE sec_type='STK'")
    contracts = cur.fetchall()
    logger.info(f"Found {len(contracts)} contracts to fetch")

    inserted_total = 0
    for con_id, symbol, sec_type, exchange, currency in contracts:
        try:
            contract = Stock(symbol, exchange, currency)
            ib.qualifyContracts(contract)

            bars = ib.reqHistoricalData(
                contract,
                endDateTime='',
                durationStr=DURATION,
                barSizeSetting=BAR_SIZE,
                whatToShow=WHAT_TO_SHOW,
                useRTH=USE_RTH,
                formatDate=1
            )

            # Handle timeout/no data
            if bars is None:
                logger.warning(f"Timeout for {symbol}")
                continue

            if not bars:
                logger.warning(f"No bars for {symbol}")
                continue

            rows = []
            for bar in bars:
                # bar.date may already be datetime after tzdata fix
                if isinstance(bar.date, str):
                    if ' ' in bar.date:
                        bar_time = datetime.strptime(bar.date, '%Y%m%d %H:%M:%S')
                    else:
                        bar_time = datetime.strptime(bar.date, '%Y%m%d')
                else:
                    bar_time = bar.date.replace(tzinfo=None)
                rows.append((con_id, bar_time, bar.open, bar.high, bar.low, bar.close, int(bar.volume), BAR_SIZE, WHAT_TO_SHOW))

            execute_values(cur, """
                INSERT INTO bronze.ibkr_historical_bars
                (con_id, bar_time, open, high, low, close, volume, bar_size, what_to_show)
                VALUES %s
                ON CONFLICT (con_id, bar_time, bar_size, what_to_show) DO UPDATE SET
                    open = EXCLUDED.open,
                    high = EXCLUDED.high,
                    low = EXCLUDED.low,
                    close = EXCLUDED.close,
                    volume = EXCLUDED.volume,
                    created_at = NOW()
            """, rows)
            conn.commit()
            inserted_total += len(rows)
            logger.info(f"{symbol}: {len(rows)} bars inserted")
            ib.sleep(1)

        except Exception as e:
            logger.error(f"Error fetching {symbol}: {e}")

    cur.close()
    conn.close()
    ib.disconnect()
    logger.info(f"Done: {inserted_total} total bars inserted")


if __name__ == '__main__':
    ingest_historical()
