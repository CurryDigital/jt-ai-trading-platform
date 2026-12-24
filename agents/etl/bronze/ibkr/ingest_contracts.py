#!/usr/bin/env python3
"""
IBKR Contract Ingestion Pipeline
Resolves contract details from TWS API and stores in bronze.ibkr_contracts
"""

import os
import sys
import asyncio
import logging
from datetime import datetime

sys.path.insert(0, os.path.expanduser('~/trading-platform/agents/etl/shared/scripts'))

from dotenv import load_dotenv
from ib_insync import IB, Stock, Forex, Future, Index, CFD, Commodity

import psycopg2
from psycopg2.extras import execute_values

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
logger = logging.getLogger('ibkr_contracts')

ENV_PATH = os.path.expanduser('~/.hermes/profiles/etl-manager/env/etl.env')
load_dotenv(ENV_PATH)

DB_HOST = os.environ['DB_HOST']
DB_PORT = int(os.environ.get('DB_PORT', 5432))
DB_USER = os.environ['DB_USER']
DB_PASSWORD = os.environ['DB_PASSWORD']
DB_NAME = os.environ['DB_NAME']

IBKR_HOST = os.environ.get('IBKR_GATEWAY_HOST', '127.0.0.1')
IBKR_PORT = int(os.environ.get('IBKR_LOCAL_TUNNEL_PORT', 14002))

WATCHLIST = [
    ('AAPL', 'STK', 'SMART', 'USD'),
    ('MSFT', 'STK', 'SMART', 'USD'),
    ('GOOGL', 'STK', 'SMART', 'USD'),
    ('AMZN', 'STK', 'SMART', 'USD'),
    ('TSLA', 'STK', 'SMART', 'USD'),
    ('NVDA', 'STK', 'SMART', 'USD'),
    ('META', 'STK', 'SMART', 'USD'),
    ('SPY', 'STK', 'SMART', 'USD'),
    ('QQQ', 'STK', 'SMART', 'USD'),
    ('EUR', 'CASH', 'IDEALPRO', 'USD'),  # EUR.USD forex
]


def get_db_conn():
    return psycopg2.connect(
        host=DB_HOST, port=DB_PORT, user=DB_USER,
        password=DB_PASSWORD, dbname=DB_NAME, sslmode='require'
    )


async def ingest_contracts():
    ib = IB()
    try:
        await ib.connectAsync('127.0.0.1', IBKR_PORT, clientId=101, timeout=15)
        logger.info(f"Connected to IBKR, server version {ib.client.serverVersion()}")
    except Exception as e:
        logger.error(f"Connection failed: {e}")
        return

    conn = get_db_conn()
    cur = conn.cursor()
    inserted = 0
    skipped = 0

    for symbol, sec_type, exchange, currency in WATCHLIST:
        try:
            if sec_type == 'STK':
                contract = Stock(symbol, exchange, currency)
            elif sec_type == 'CASH':
                contract = Forex(symbol + currency)
            else:
                logger.warning(f"Unsupported sec_type {sec_type} for {symbol}")
                skipped += 1
                continue

            details = await ib.reqContractDetailsAsync(contract)
            if not details:
                logger.warning(f"No contract details for {symbol}")
                skipped += 1
                continue

            d = details[0]
            c = d.contract

            cur.execute("""
                INSERT INTO bronze.ibkr_contracts
                (con_id, symbol, sec_type, exchange, primary_exchange, currency, local_symbol, trading_class)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (con_id) DO UPDATE SET
                    symbol = EXCLUDED.symbol,
                    exchange = EXCLUDED.exchange,
                    primary_exchange = EXCLUDED.primary_exchange,
                    local_symbol = EXCLUDED.local_symbol,
                    trading_class = EXCLUDED.trading_class,
                    created_at = NOW()
            """, (c.conId, c.symbol, c.secType, c.exchange,
                  c.primaryExchange, c.currency, c.localSymbol, c.tradingClass))
            inserted += 1
            logger.info(f"Inserted/updated {symbol} (conId={c.conId})")
            await asyncio.sleep(0.5)

        except Exception as e:
            logger.error(f"Error processing {symbol}: {e}")
            skipped += 1

    conn.commit()
    cur.close()
    conn.close()
    ib.disconnect()
    logger.info(f"Done: {inserted} inserted, {skipped} skipped")


if __name__ == '__main__':
    asyncio.run(ingest_contracts())
