"""Database connection helper."""
import pymysql
from flask import g
from config import config


def get_db():
    """Get MySQL connection for current request. Uses g to store per-request."""
    if 'db' not in g:
        cfg = config['default']
        g.db = pymysql.connect(
            host='localhost',
            user='root',
            password='Vini01',
            database='crm_system',
            cursorclass=pymysql.cursors.DictCursor,
            autocommit=True,
        )
    return g.db


def close_db(e=None):
    if 'db' in g:
        g.db.close()
        g.pop('db', None)
