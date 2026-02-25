"""Queries API routes."""
import io
import csv
from flask import Blueprint, request, session, jsonify, send_file
from utils.db import get_db
from utils.security import sanitize_input
from decorators import require_auth

queries_bp = Blueprint('queries', __name__)


def _branch_filter():
    branch_id = None if session.get('user_role') == 'admin' else session.get('user_branch_id')
    return branch_id


@queries_bp.route('/')
@require_auth
def list_queries():
    branch = request.args.get('branch')
    stage = request.args.get('stage')
    priority = request.args.get('priority')
    search = request.args.get('search', '').strip()
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 10))

    branch_id = _branch_filter()
    if branch:
        branch_id = int(branch)

    where_conditions = ['q.deleted_at IS NULL']
    params = []

    if branch_id:
        where_conditions.append('q.branch_id = %s')
        params.append(branch_id)
    if stage:
        where_conditions.append('q.stage = %s')
        params.append(stage)
    if priority:
        where_conditions.append('q.priority = %s')
        params.append(priority)
    if search:
        where_conditions.append('(c.name LIKE %s OR c.contact LIKE %s OR q.source LIKE %s)')
        sp = f'%{search}%'
        params.extend([sp, sp, sp])

    where_clause = ' AND '.join(where_conditions)
    db = get_db()

    with db.cursor() as cur:
        cur.execute(
            f'SELECT COUNT(*) as total FROM queries q LEFT JOIN customers c ON q.customer_id = c.id WHERE {where_clause}',
            params
        )
        total = cur.fetchone()['total']

        offset = (page - 1) * limit
        params.extend([limit, offset])
        cur.execute(
            f"""SELECT q.*, c.name as customer_name, c.contact as customer_contact,
                u.name as assigned_to_name, b.name as branch_name
                FROM queries q LEFT JOIN customers c ON q.customer_id = c.id
                LEFT JOIN users u ON q.assigned_to = u.id LEFT JOIN branches b ON q.branch_id = b.id
                WHERE {where_clause} ORDER BY q.created_at DESC LIMIT %s OFFSET %s""",
            params
        )
        rows = cur.fetchall()

    import math
    return jsonify(
        success=True,
        data=rows,
        pagination={'total': total, 'page': page, 'limit': limit, 'pages': math.ceil(total / limit) if limit else 0}
    )


@queries_bp.route('/export/csv')
@require_auth
def export_csv():
    branch = request.args.get('branch')
    stage = request.args.get('stage')
    priority = request.args.get('priority')
    branch_id = _branch_filter()
    if branch:
        branch_id = int(branch)

    where_conditions = ['q.deleted_at IS NULL']
    params = []
    if branch_id:
        where_conditions.append('q.branch_id = %s')
        params.append(branch_id)
    if stage:
        where_conditions.append('q.stage = %s')
        params.append(stage)
    if priority:
        where_conditions.append('q.priority = %s')
        params.append(priority)
    where_clause = ' AND '.join(where_conditions)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            f"""SELECT c.name as "Customer Name", c.contact as "Contact", q.stage as "Stage",
                q.priority as "Priority", q.nature as "Nature", q.source as "Source",
                u.name as "Assigned To", b.name as "Branch", q.created_at as "Created Date"
                FROM queries q LEFT JOIN customers c ON q.customer_id = c.id
                LEFT JOIN users u ON q.assigned_to = u.id LEFT JOIN branches b ON q.branch_id = b.id
                WHERE {where_clause} ORDER BY q.created_at DESC""",
            params
        )
        rows = cur.fetchall()

    output = io.StringIO()
    if rows:
        writer = csv.DictWriter(output, fieldnames=rows[0].keys())
        writer.writeheader()
        for r in rows:
            writer.writerow({k: (v.isoformat() if hasattr(v, 'isoformat') else v) for k, v in r.items()})
    output.seek(0)
    return send_file(
        io.BytesIO(output.getvalue().encode('utf-8')),
        mimetype='text/csv',
        as_attachment=True,
        download_name='queries_export.csv'
    )


@queries_bp.route('/<int:id>')
@require_auth
def get_query(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            """SELECT q.*, c.name as customer_name, c.contact as customer_contact, c.email as customer_email,
                u.name as assigned_to_name, b.name as branch_name
                FROM queries q LEFT JOIN customers c ON q.customer_id = c.id
                LEFT JOIN users u ON q.assigned_to = u.id LEFT JOIN branches b ON q.branch_id = b.id
                WHERE q.id = %s AND q.deleted_at IS NULL""",
            (id,)
        )
        row = cur.fetchone()
    if not row:
        return jsonify(success=False, message='Query not found'), 404
    return jsonify(success=True, data=row)


@queries_bp.route('/', methods=['POST'])
@require_auth
def create_query():
    data = sanitize_input(request.get_json() or {})
    branch_id = data.get('branch_id') or session.get('user_branch_id')
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            """INSERT INTO queries (customer_id, stage, priority, nature, source, assigned_to, branch_id, notes)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
            (
                data.get('customer_id'),
                data.get('stage') or 'New',
                data.get('priority') or 'Medium',
                data.get('nature') or 'Domestic',
                data.get('source') or '',
                data.get('assigned_to') or None,
                branch_id,
                data.get('notes') or ''
            )
        )
        new_id = cur.lastrowid
    return jsonify(success=True, message='Query created successfully', id=new_id)


@queries_bp.route('/<int:id>', methods=['PUT'])
@require_auth
def update_query(id):
    data = sanitize_input(request.get_json() or {})
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            """UPDATE queries SET stage=%s, priority=%s, nature=%s, source=%s, assigned_to=%s, notes=%s, updated_at=NOW()
               WHERE id=%s AND deleted_at IS NULL""",
            (
                data.get('stage'),
                data.get('priority'),
                data.get('nature'),
                data.get('source'),
                data.get('assigned_to') or None,
                data.get('notes') or '',
                id
            )
        )
    return jsonify(success=True, message='Query updated successfully')


@queries_bp.route('/<int:id>', methods=['DELETE'])
@require_auth
def delete_query(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute('UPDATE queries SET deleted_at = NOW() WHERE id = %s', (id,))
    return jsonify(success=True, message='Query deleted successfully')
