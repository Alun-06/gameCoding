"""用户路由 — 个人信息/数据同步"""
from flask import Blueprint, request, jsonify
from services.data_service import find_one, update

user_bp = Blueprint('user', __name__)

TITLES = ['见习学徒','初级修士','青铜修士','白银贤者','黄金宗师','钻石大师','传说圣者','至尊贤者']

@user_bp.route('/<int:uid>', methods=['GET'])
def get_user(uid):
    user = find_one('users', 'id', uid)
    if not user:
        return jsonify({'error': '用户不存在'}), 404
    return jsonify({'user': _safe(user)})

@user_bp.route('/<int:uid>', methods=['PUT'])
def update_user(uid):
    """同步前端数据到后端"""
    user = find_one('users', 'id', uid)
    if not user:
        return jsonify({'error': '用户不存在'}), 404
    data = request.json
    allowed = ['nickname','level','exp','coins','gems','title',
               'achievements','boss_defeated','shop_owned']
    updates = {k: v for k, v in data.items() if k in allowed}
    # 自动计算称号
    lv = updates.get('level', user.get('level', 1))
    updates['title'] = TITLES[min(lv // 3, len(TITLES)-1)]
    updates['level'] = lv
    update('users', 'id', uid, updates)
    return jsonify({'message': '已同步', 'user': _safe(find_one('users','id',uid))})

@user_bp.route('/<int:uid>/sync', methods=['POST'])
def sync_user(uid):
    """增量同步 — 接收前端全量数据写入"""
    user = find_one('users', 'id', uid)
    if not user:
        # 首次同步，创建用户
        data = request.json
        data['id'] = uid
        from services.data_service import insert
        insert('users', data)
        return jsonify({'message': '已创建', 'user': _safe(data)}), 201
    data = request.json
    update('users', 'id', uid, data)
    return jsonify({'message': '已同步', 'user': _safe(find_one('users','id',uid))})

def _safe(user):
    return {k: v for k, v in user.items() if k != 'password'}
