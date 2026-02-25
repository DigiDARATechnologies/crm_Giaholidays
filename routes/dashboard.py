"""Dashboard API routes."""
from flask import Blueprint, session, jsonify
from utils.db import get_db
from decorators import require_auth

dashboard_bp = Blueprint('dashboard', __name__)


@dashboard_bp.route('/stats')
@require_auth
def stats():
    db = get_db()
    branch_id = None if session.get('user_role') == 'admin' else session.get('user_branch_id')
    branch_filter = ' AND q.branch_id = %s' if branch_id else ''
    branch_params = [branch_id] if branch_id else []

    with db.cursor() as cur:
        cur.execute(
            f'SELECT COUNT(*) as total FROM queries q WHERE q.deleted_at IS NULL{branch_filter}',
            branch_params
        )
        total_leads = cur.fetchone()['total']
        total_queries = total_leads

        cur.execute(
            f"""SELECT COUNT(*) as total FROM queries q
                WHERE q.deleted_at IS NULL AND q.stage NOT IN ('Closed', 'Converted'){branch_filter}""",
            branch_params
        )
        pending_followups = cur.fetchone()['total']

        cur.execute('SELECT COUNT(*) as total FROM branches WHERE deleted_at IS NULL')
        total_branches = cur.fetchone()['total']

        if branch_id:
            cur.execute(
                """SELECT COUNT(*) as total FROM customers c WHERE c.deleted_at IS NULL
                   AND EXISTS (SELECT 1 FROM queries q WHERE q.customer_id = c.id AND q.branch_id = %s)""",
                (branch_id,)
            )
        else:
            cur.execute('SELECT COUNT(*) as total FROM customers c WHERE c.deleted_at IS NULL')
        total_customers = cur.fetchone()['total']

        if branch_id:
            cur.execute(
                """SELECT COUNT(*) as total FROM customers c
                   WHERE c.deleted_at IS NULL AND MONTH(c.created_at) = MONTH(CURRENT_DATE())
                   AND YEAR(c.created_at) = YEAR(CURRENT_DATE())
                   AND EXISTS (SELECT 1 FROM queries q WHERE q.customer_id = c.id AND q.branch_id = %s)""",
                (branch_id,)
            )
        else:
            cur.execute(
                """SELECT COUNT(*) as total FROM customers c
                   WHERE c.deleted_at IS NULL AND MONTH(c.created_at) = MONTH(CURRENT_DATE())
                   AND YEAR(c.created_at) = YEAR(CURRENT_DATE())"""
            )
        new_customers = cur.fetchone()['total']

        cur.execute(
            f"""SELECT COUNT(DISTINCT c.id) as total FROM customers c
                INNER JOIN queries q ON q.customer_id = c.id
                WHERE c.deleted_at IS NULL AND q.deleted_at IS NULL
                AND MONTH(q.updated_at) = MONTH(CURRENT_DATE()) AND YEAR(q.updated_at) = YEAR(CURRENT_DATE()){branch_filter}""",
            branch_params
        )
        active_customers = cur.fetchone()['total']

        cur.execute(
            f"""SELECT DATE_FORMAT(created_at, '%%Y-%%m') as month, COUNT(*) as count
                FROM queries WHERE deleted_at IS NULL
                AND created_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH){branch_filter}
                GROUP BY month ORDER BY month ASC""",
            branch_params
        )
        history_chart = cur.fetchall()

        cur.execute(
            f"""SELECT DATE_FORMAT(created_at, '%%Y-%%m') as month, COUNT(*) as count
                FROM queries WHERE deleted_at IS NULL
                AND created_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH){branch_filter}
                GROUP BY month ORDER BY count DESC"""
        )
        peak_low_months = cur.fetchall()

        cur.execute(
            """SELECT b.name as branch_name, COUNT(q.id) as query_count
               FROM branches b LEFT JOIN queries q ON q.branch_id = b.id AND q.deleted_at IS NULL
               WHERE b.deleted_at IS NULL GROUP BY b.id, b.name ORDER BY query_count DESC"""
        )
        branch_demand = cur.fetchall()

        # Seasonal forecast placeholder (simplified)
        cur.execute(
            """SELECT DATE_FORMAT(DATE_ADD(CURRENT_DATE(), INTERVAL n MONTH), '%%Y-%%m') as month, 0 as forecast
               FROM (SELECT 0 as n UNION SELECT 1 UNION SELECT 2) months"""
        )
        seasonal_forecast = cur.fetchall()

    return jsonify(
        success=True,
        data={
            'totalLeads': total_leads,
            'totalQueries': total_queries,
            'pendingFollowups': pending_followups,
            'totalBranches': total_branches,
            'totalCustomers': total_customers,
            'newCustomers': new_customers,
            'activeCustomers': active_customers,
            'seasonalForecast': seasonal_forecast,
            'peakLowMonths': peak_low_months,
            'branchDemand': branch_demand,
            'historyChart': history_chart,
        }
    )
