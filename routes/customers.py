"""Customers API routes."""
import math
from flask import Blueprint, request, session, jsonify
from utils.db import get_db
from utils.security import sanitize_input
from decorators import require_auth

customers_bp = Blueprint('customers', __name__)


def _branch_filter():
    return None if session.get('user_role') == 'admin' else session.get('user_branch_id')


@customers_bp.route('/')
@require_auth
def list_customers():
    search = (request.args.get('search') or '').strip()
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 10))
    branch_id = _branch_filter()

    where = ['c.deleted_at IS NULL']
    params = []
    if search:
        where.append('(c.name LIKE %s OR c.contact LIKE %s OR c.email LIKE %s)')
        sp = f'%{search}%'
        params.extend([sp, sp, sp])
    if branch_id:
        where.append('EXISTS (SELECT 1 FROM queries q WHERE q.customer_id = c.id AND q.branch_id = %s)')
        params.append(branch_id)
    where_clause = ' AND '.join(where)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(f'SELECT COUNT(*) as total FROM customers c WHERE {where_clause}', params)
        total = cur.fetchone()['total']
        offset = (page - 1) * limit
        cur.execute(
            f"""SELECT c.*,
                (SELECT COUNT(*) FROM queries q WHERE q.customer_id = c.id AND q.deleted_at IS NULL) as query_count,
                (SELECT COUNT(*) FROM enquiries e WHERE e.customer_id = c.id AND e.deleted_at IS NULL) as enquiry_count
                FROM customers c WHERE {where_clause} ORDER BY c.created_at DESC LIMIT %s OFFSET %s""",
            params + [limit, offset]
        )
        rows = cur.fetchall()

    return jsonify(
        success=True,
        data=rows,
        pagination={'total': total, 'page': page, 'limit': limit, 'pages': math.ceil(total / limit) if limit else 0}
    )


@customers_bp.route('/<int:id>')
@require_auth
def get_customer(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT * FROM customers WHERE id = %s AND deleted_at IS NULL', (id,))
        customer = cur.fetchone()
    if not customer:
        return jsonify(success=False, message='Customer not found'), 404

    with db.cursor() as cur:
        cur.execute(
            """SELECT q.*, b.name as branch_name, u.name as assigned_to_name
               FROM queries q LEFT JOIN branches b ON q.branch_id = b.id LEFT JOIN users u ON q.assigned_to = u.id
               WHERE q.customer_id = %s AND q.deleted_at IS NULL ORDER BY q.created_at DESC""",
            (id,)
        )
        queries = cur.fetchall()
        cur.execute(
            """SELECT e.*, b.name as branch_name FROM enquiries e LEFT JOIN branches b ON e.branch_id = b.id
               WHERE e.customer_id = %s AND e.deleted_at IS NULL ORDER BY e.created_at DESC""",
            (id,)
        )
        enquiries = cur.fetchall()

    out = dict(customer)
    out['queries'] = queries
    out['enquiries'] = enquiries
    return jsonify(success=True, data=out)


@customers_bp.route('/', methods=['POST'])
@require_auth
def create_customer():
    data = sanitize_input(request.get_json() or {})
    if not data.get('name') or not data.get('contact'):
        return jsonify(success=False, message='Name and contact are required'), 400
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            """INSERT INTO customers (name, contact, email, address, city, state, pincode)
               VALUES (%s, %s, %s, %s, %s, %s, %s)""",
            (
                data.get('name'),
                data.get('contact'),
                data.get('email') or None,
                data.get('address') or None,
                data.get('city') or None,
                data.get('state') or None,
                data.get('pincode') or None
            )
        )
        new_id = cur.lastrowid
    return jsonify(success=True, message='Customer created successfully', id=new_id)


@customers_bp.route('/<int:id>', methods=['PUT'])
@require_auth
def update_customer(id):
    data = sanitize_input(request.get_json() or {})
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            """UPDATE customers SET name=%s, contact=%s, email=%s, address=%s, city=%s, state=%s, pincode=%s, updated_at=NOW()
               WHERE id=%s AND deleted_at IS NULL""",
            (
                data.get('name'),
                data.get('contact'),
                data.get('email') or None,
                data.get('address') or None,
                data.get('city') or None,
                data.get('state') or None,
                data.get('pincode') or None,
                id
            )
        )
    return jsonify(success=True, message='Customer updated successfully')


@customers_bp.route('/<int:id>', methods=['DELETE'])
@require_auth
def delete_customer(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute('UPDATE customers SET deleted_at = NOW() WHERE id = %s', (id,))
    return jsonify(success=True, message='Customer deleted successfully')
