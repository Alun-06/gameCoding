"""排行榜路由"""
from flask import Blueprint, jsonify
from services.data_service import read

leaderboard_bp = Blueprint('leaderboard', __name__)

@leaderboard_bp.route('/global', methods=['GET'])
def global_rank():
    users = read('users', [])
    ranked = sorted(users, key=lambda u: (u.get('exp',0), u.get('level',0)), reverse=True)
    result = []
    for rank, u in enumerate(ranked[:20], 1):
        result.append({
            'rank': rank,
            'id': u['id'],
            'username': u.get('username',''),
            'nickname': u.get('nickname',''),
            'level': u.get('level',1),
            'exp': u.get('exp',0),
            'title': u.get('title','见习学徒'),
            'boss_defeated': len(u.get('boss_defeated',[])),
        })
    return jsonify({'leaderboard': result})

@leaderboard_bp.route('/user/<int:uid>', methods=['GET'])
def user_rank(uid):
    users = read('users', [])
    ranked = sorted(users, key=lambda u: (u.get('exp',0), u.get('level',0)), reverse=True)
    for rank, u in enumerate(ranked, 1):
        if u['id'] == uid:
            return jsonify({
                'rank': rank,
                'total': len(users),
                'user': {
                    'id': u['id'], 'username': u.get('username',''),
                    'level': u.get('level',1), 'exp': u.get('exp',0),
                    'title': u.get('title',''), 'boss_defeated': len(u.get('boss_defeated',[])),
                }
            })
    return jsonify({'error': '未找到排名'}), 404
