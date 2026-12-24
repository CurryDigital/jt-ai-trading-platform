#!/usr/bin/env python3
"""
Shared database connection module for Hermes ETL Manager.
Uses credentials from ~/.hermes/profiles/etl-manager/env/etl.env
"""

import os
import psycopg2
from dotenv import load_dotenv

def get_connection():
    """
    Connect to PostgreSQL using credentials from Hermes-managed env file.
    """
    env_path = os.path.expanduser('~/.hermes/profiles/etl-manager/env/etl.env')
    load_dotenv(env_path)
    
    host = os.environ['DB_HOST']
    port = int(os.environ.get('DB_PORT', 5432))
    user = os.environ['DB_USER']
    dbname = os.environ['DB_NAME']
    password = os.environ['DB_PASSWORD']
    
    conn = psycopg2.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        dbname=dbname,
        sslmode='require'
    )
    
    return conn
