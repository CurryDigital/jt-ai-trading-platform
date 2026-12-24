#!/usr/bin/env python3
"""
IBKR Account Snapshot Ingestion Pipeline
Fetches account summary and positions from TWS API and stores in bronze schema.
"""

import os
import sys
import logging
from datetime import datetime

sys.path.insert(0, os.path.expanduser('~/trading-platform/agents/etl/shared/scripts'))

from dotenv import load_dotenv
from ib_insync import IB

import psycopg2

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
logger = logging.getLogger('ibkr_account')

ENV_PATH = os.path.expanduser('~/.hermes/profiles/etl-manager/env/etl.env')
load_dotenv(ENV_PATH)

DB_HOST = os.environ['DB_HOST']
DB_PORT = int(os.environ.get('DB_PORT', 5432))
DB_USER = os.environ['DB_USER']
DB_PASSWORD = os.environ['DB_PASSWORD']
DB_NAME = os.environ['DB_NAME']

IBKR_PORT = int(os.environ.get('IBKR_LOCAL_TUNNEL_PORT', 14002))


def get_db_conn():
    return psycopg2.connect(
        host=DB_HOST, port=DB_PORT, user=DB_USER,
        password=DB_PASSWORD, dbname=DB_NAME, sslmode='require'
    )


def ingest_account():
    ib = IB()
    try:
        ib.connect('127.0.0.1', IBKR_PORT, clientId=103, timeout=15)
        logger.info(f"Connected to IBKR, server version {ib.client.serverVersion()}")
    except Exception as e:
        logger.error(f"Connection failed: {e}")
        return

    conn = get_db_conn()
    cur = conn.cursor()
    recorded_at = datetime.utcnow()

    # Account summary
    accounts = ib.managedAccounts()
    logger.info(f"Accounts: {accounts}")

    for account in accounts:
        summary = ib.accountSummary(account)
        # Aggregate key metrics into a single row per snapshot
        metrics = {item.tag: (item.value, item.currency) for item in summary}
        cur.execute("""
            INSERT INTO bronze.ibkr_account_summary
            (account, net_liquidation, cash_hkd, cash_usd, available_funds, buying_power, position_count, fetched_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (account) DO UPDATE SET
                net_liquidation = EXCLUDED.net_liquidation,
                cash_hkd = EXCLUDED.cash_hkd,
                cash_usd = EXCLUDED.cash_usd,
                available_funds = EXCLUDED.available_funds,
                buying_power = EXCLUDED.buying_power,
                position_count = EXCLUDED.position_count,
                fetched_at = EXCLUDED.fetched_at
        """, (
            account,
            metrics.get('NetLiquidation', (None, None))[0],
            metrics.get('CashBalance', (None, 'HKD'))[0] if metrics.get('CashBalance', (None, 'HKD'))[1] == 'HKD' else None,
            metrics.get('CashBalance', (None, 'USD'))[0] if metrics.get('CashBalance', (None, 'USD'))[1] == 'USD' else None,
            metrics.get('AvailableFunds', (None, None))[0],
            metrics.get('BuyingPower', (None, None))[0],
            len(ib.positions()),
            recorded_at
        ))
        logger.info(f"Account {account}: {len(summary)} summary tags")

    # Positions
    positions = ib.positions()
    for pos in positions:
        cur.execute("""
            INSERT INTO bronze.ibkr_positions (account, con_id, symbol, sec_type, exchange, currency, position, avg_cost, recorded_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (account, con_id, recorded_at) DO UPDATE SET
                position = EXCLUDED.position,
                avg_cost = EXCLUDED.avg_cost
        """, (pos.account, pos.contract.conId, pos.contract.symbol,
              pos.contract.secType, pos.contract.exchange, pos.contract.currency,
              pos.position, pos.avgCost, recorded_at))
    logger.info(f"Positions: {len(positions)} records")

    conn.commit()
    cur.close()
    conn.close()
    ib.disconnect()
    logger.info("Account snapshot done")


if __name__ == '__main__':
    ingest_account()
