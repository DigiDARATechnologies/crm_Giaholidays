"""Attendance API routes."""
import math
from datetime import date
from flask import Blueprint, request, session, jsonify
from utils.db import get_db
from decorators import require_auth, require_role

attendance_bp = Blueprint('attendance', __name__)


@attendance_bp.route('/checkin', methods=['POST'])
@require_auth
def checkin():
    db = get_db()
    user_id = session['user_id']
    today = date.today().isoformat()
    with db.cursor() as cur:
        cur.execute('SELECT id FROM attendance WHERE user_id = %s AND DATE(check_in_time) = %s', (user_id, today))
        if cur.fetchone():
            return jsonify(success=False, message='Already checked in today'), 400
        cur.execute('INSERT INTO attendance (user_id, check_in_time) VALUES (%s, NOW())', (user_id,))
        new_id = cur.lastrowid
    return jsonify(success=True, message='Checked in successfully', id=new_id)


@attendance_bp.route('/checkout', methods=['POST'])
@require_auth
def checkout():
    db = get_db()
    user_id = session['user_id']
    today = date.today().isoformat()
    with db.cursor() as cur:
        cur.execute(
            'SELECT id, check_in_time FROM attendance WHERE user_id = %s AND DATE(check_in_time) = %s AND check_out_time IS NULL',
            (user_id, today)
        )
        row = cur.fetchone()
    if not row:
        return jsonify(success=False, message='No check-in found for today'), 400

    from datetime import datetime
    check_in = row['check_in_time']
    if hasattr(check_in, 'timestamp'):
        start = check_in.timestamp()
    else:
        start = datetime.combine(check_in.date() if hasattr(check_in, 'date') else today, check_in.time()).timestamp()
    end = datetime.utcnow().timestamp()
    working_hours = (end - start) / 3600.0

    with db.cursor() as cur:
        cur.execute('UPDATE attendance SET check_out_time = NOW(), working_hours = %s WHERE id = %s', (working_hours, row['id']))
    return jsonify(success=True, message='Checked out successfully', workingHours=round(working_hours, 2))


@attendance_bp.route('/my')
@require_auth
def my_attendance():
    month = request.args.get('month')
    year = request.args.get('year')
    user_id = session['user_id']
    where = ['user_id = %s']
    params = [user_id]
    if month and year:
        where.append('MONTH(check_in_time) = %s AND YEAR(check_in_time) = %s')
        params.extend([month, year])
    where_clause = ' AND '.join(where)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            f"""SELECT id, DATE(check_in_time) as date, TIME(check_in_time) as check_in_time,
                TIME(check_out_time) as check_out_time, working_hours, status
                FROM attendance WHERE {where_clause} ORDER BY check_in_time DESC""",
            params
        )
        rows = cur.fetchall()

    # Ensure date is string for JSON
    for r in rows:
        if r.get('date') and hasattr(r['date'], 'isoformat'):
            r['date'] = r['date'].isoformat()
        if r.get('check_in_time') and hasattr(r['check_in_time'], 'total_seconds'):
            r['check_in_time'] = str(r['check_in_time'])
        if r.get('check_out_time') and hasattr(r['check_out_time'], 'total_seconds'):
            r['check_out_time'] = str(r['check_out_time'])
    return jsonify(success=True, data=rows)


@attendance_bp.route('/')
@require_auth
@require_role('admin')
def list_attendance():
    user_id = request.args.get('user_id')
    month = request.args.get('month')
    year = request.args.get('year')
    branch = request.args.get('branch')
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 50))

    where = ['a.deleted_at IS NULL']
    params = []
    if user_id:
        where.append('a.user_id = %s')
        params.append(user_id)
    if month and year:
        where.append('MONTH(a.check_in_time) = %s AND YEAR(a.check_in_time) = %s')
        params.extend([month, year])
    if branch:
        where.append('u.branch_id = %s')
        params.append(branch)
    where_clause = ' AND '.join(where)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            f'SELECT COUNT(*) as total FROM attendance a LEFT JOIN users u ON a.user_id = u.id WHERE {where_clause}',
            params
        )
        total = cur.fetchone()['total']
        cur.execute(
            f"""SELECT a.id, a.user_id, u.name as user_name, b.name as branch_name,
                DATE(a.check_in_time) as date, TIME(a.check_in_time) as check_in_time,
                TIME(a.check_out_time) as check_out_time, a.working_hours, a.status
                FROM attendance a LEFT JOIN users u ON a.user_id = u.id LEFT JOIN branches b ON u.branch_id = b.id
                WHERE {where_clause} ORDER BY a.check_in_time DESC LIMIT %s OFFSET %s""",
            params + [limit, (page - 1) * limit]
        )
        rows = cur.fetchall()

    return jsonify(
        success=True,
        data=rows,
        pagination={'total': total, 'page': page, 'limit': limit, 'pages': math.ceil(total / limit) if limit else 0}
    )


@attendance_bp.route('/stats')
@require_auth
@require_role('admin')
def stats():
    month = request.args.get('month')
    year = request.args.get('year')
    where = ['a.deleted_at IS NULL']
    params = []
    if month and year:
        where.append('MONTH(a.check_in_time) = %s AND YEAR(a.check_in_time) = %s')
        params.extend([month, year])
    where_clause = ' AND '.join(where)
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            f"""SELECT COUNT(DISTINCT a.user_id) as total_users, COUNT(*) as total_records,
                SUM(a.working_hours) as total_hours, AVG(a.working_hours) as avg_hours
                FROM attendance a WHERE {where_clause}""",
            params
        )
        row = cur.fetchone()
    return jsonify(success=True, data=row)
