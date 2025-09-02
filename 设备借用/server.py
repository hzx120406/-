from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import os
from datetime import datetime

app = Flask(__name__)
CORS(app)  # 允许跨域请求

# 数据存储文件
DATA_FILE = 'borrow_records.json'

# 初始化数据文件
def init_data_file():
    if not os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'w') as f:
            json.dump([], f)

# 获取所有记录
@app.route('/api/records', methods=['GET'])
def get_all_records():
    init_data_file()
    with open(DATA_FILE, 'r') as f:
        records = json.load(f)
    return jsonify(records)

# 创建新的借用记录
@app.route('/api/records', methods=['POST'])
def create_record():
    init_data_file()
    data = request.json
    
    # 验证必要字段
    required_fields = ['borrowerName', 'borrowerId', 'deviceName', 'deviceId', 'borrowDate', 'expectedReturnDate']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'Missing required field: {field}'}), 400
    
    # 生成唯一ID和创建时间
    record = {
        'id': str(datetime.now().timestamp()).replace('.', ''),
        'borrowerName': data['borrowerName'],
        'borrowerId': data['borrowerId'],
        'deviceName': data['deviceName'],
        'deviceId': data['deviceId'],
        'borrowDate': data['borrowDate'],
        'expectedReturnDate': data['expectedReturnDate'],
        'borrowPurpose': data.get('borrowPurpose', ''),
        'image': data.get('image', None),
        'returnDate': None,
        'deviceCondition': None,
        'returnNotes': None,
        'returnImage': None,
        'status': 'borrowed',
        'createdAt': datetime.now().isoformat()
    }
    
    # 读取现有记录
    with open(DATA_FILE, 'r') as f:
        records = json.load(f)
    
    # 添加新记录
    records.append(record)
    
    # 保存到文件
    with open(DATA_FILE, 'w') as f:
        json.dump(records, f)
    
    return jsonify(record), 201

# 更新归还记录
@app.route('/api/records/<record_id>', methods=['PUT'])
def update_record(record_id):
    init_data_file()
    data = request.json
    
    # 读取现有记录
    with open(DATA_FILE, 'r') as f:
        records = json.load(f)
    
    # 查找要更新的记录
    record_index = next((i for i, r in enumerate(records) if r['id'] == record_id), None)
    
    if record_index is None:
        return jsonify({'error': 'Record not found'}), 404
    
    # 更新记录
    record = records[record_index]
    record['returnDate'] = data.get('returnDate')
    record['deviceCondition'] = data.get('deviceCondition')
    record['returnNotes'] = data.get('returnNotes')
    record['returnImage'] = data.get('returnImage')
    record['status'] = 'returned'  # 更新状态为已归还
    
    # 保存到文件
    with open(DATA_FILE, 'w') as f:
        json.dump(records, f)
    
    return jsonify(record)

# 根据borrowerId和deviceId查找借用中记录
@app.route('/api/records/find', methods=['GET'])
def find_record():
    init_data_file()
    borrower_id = request.args.get('borrowerId')
    device_id = request.args.get('deviceId')
    
    if not borrower_id or not device_id:
        return jsonify({'error': 'Missing borrowerId or deviceId'}), 400
    
    with open(DATA_FILE, 'r') as f:
        records = json.load(f)
    
    # 查找借用中且匹配的记录
    matched_record = next((r for r in records 
                          if r['borrowerId'] == borrower_id 
                          and r['deviceId'] == device_id 
                          and r['status'] == 'borrowed'), None)
    
    if matched_record:
        return jsonify(matched_record)
    else:
        return jsonify({'error': 'Record not found'}), 404

# 搜索记录
@app.route('/api/records/search', methods=['GET'])
def search_records():
    init_data_file()
    search_term = request.args.get('q', '').lower()
    
    with open(DATA_FILE, 'r') as f:
        records = json.load(f)
    
    if not search_term:
        # 如果搜索词为空，返回所有记录
        return jsonify(records)
    
    # 搜索匹配的记录
    filtered_records = [
        r for r in records 
        if search_term in r['borrowerId'].lower() or search_term in r['deviceId'].lower()
    ]
    
    return jsonify(filtered_records)

# 添加一些初始的模拟数据
@app.route('/api/init-mock-data', methods=['POST'])
def init_mock_data():
    mock_records = [
        {
            'id': '1725000000000',
            'borrowerName': '张三',
            'borrowerId': 'zhangsan001',
            'deviceName': '笔记本电脑',
            'deviceId': 'laptop001',
            'borrowDate': '2023-08-01',
            'expectedReturnDate': '2023-08-05',
            'borrowPurpose': '项目开发',
            'image': None,
            'returnDate': '2023-08-04',
            'deviceCondition': 'good',
            'returnNotes': '设备完好',
            'returnImage': None,
            'status': 'returned',
            'createdAt': '2023-08-01T10:00:00'
        },
        {
            'id': '1725000000001',
            'borrowerName': '李四',
            'borrowerId': 'lisi002',
            'deviceName': '投影仪',
            'deviceId': 'projector001',
            'borrowDate': '2023-08-02',
            'expectedReturnDate': '2023-08-03',
            'borrowPurpose': '会议演示',
            'image': None,
            'returnDate': None,
            'deviceCondition': None,
            'returnNotes': None,
            'returnImage': None,
            'status': 'borrowed',
            'createdAt': '2023-08-02T14:30:00'
        },
        {
            'id': '1725000000002',
            'borrowerName': '王五',
            'borrowerId': 'wangwu003',
            'deviceName': '相机',
            'deviceId': 'camera001',
            'borrowDate': '2023-08-03',
            'expectedReturnDate': '2023-08-10',
            'borrowPurpose': '产品拍摄',
            'image': None,
            'returnDate': None,
            'deviceCondition': None,
            'returnNotes': None,
            'returnImage': None,
            'status': 'borrowed',
            'createdAt': '2023-08-03T09:15:00'
        }
    ]
    
    with open(DATA_FILE, 'w') as f:
        json.dump(mock_records, f)
    
    return jsonify({'message': 'Mock data initialized'}), 201

if __name__ == '__main__':
    # 在开发环境中运行，便于测试
    app.run(debug=True, host='0.0.0.0', port=5000)