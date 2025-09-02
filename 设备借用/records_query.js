// 设备借用记录查询系统的JavaScript代码

// DOM元素引用
const mobileMenuButton = document.getElementById('mobile-menu-button');
const mobileMenu = document.getElementById('mobile-menu');
const searchRecordsButton = document.getElementById('search-records');
const searchIdInput = document.getElementById('search-id');
const recordsTableBody = document.getElementById('records-table-body');
const paginationControls = document.getElementById('pagination-controls');
const prevPageButton = document.getElementById('prev-page');
const nextPageButton = document.getElementById('next-page');
const showingStart = document.getElementById('showing-start');
const showingEnd = document.getElementById('showing-end');
const totalRecords = document.getElementById('total-records');
// 密码验证相关元素
const passwordModal = document.getElementById('password-modal');
const passwordForm = document.getElementById('password-form');
const passwordInput = document.getElementById('password');
const passwordError = document.getElementById('password-error');
// 主内容区域
const mainContent = document.querySelector('main');
const headerElement = document.querySelector('header');
const footerElement = document.querySelector('footer');

// 正确密码
const CORRECT_PASSWORD = 'hzx';

// 全局变量
let currentPage = 1;
const recordsPerPage = 5;
let filteredRecords = [];

// 初始化应用
function initApp() {
    // 绑定事件监听器
    bindEventListeners();
    
    // 加载并显示记录
    loadAndDisplayRecords();
}

// 绑定所有事件监听器
function bindEventListeners() {
    // 密码表单提交
    passwordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await validatePassword();
    });
    
    // 允许按下Enter键提交密码
    passwordInput.addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            await validatePassword();
        }
    });
    
    // 移动端菜单
    mobileMenuButton.addEventListener('click', toggleMobileMenu);
    
    // 平滑滚动
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                window.scrollTo({
                    top: target.offsetTop - 80,
                    behavior: 'smooth'
                });
                // 如果是移动端，点击后关闭菜单
                if (mobileMenu.classList.contains('block')) {
                    mobileMenu.classList.remove('block');
                }
            }
        });
    });
    
    // 搜索记录
    searchRecordsButton.addEventListener('click', async () => {
        await searchRecords();
    });
    searchIdInput.addEventListener('keypress', async function(e) {
        if (e.key === 'Enter') {
            await searchRecords();
        }
    });
    
    // 分页控制
    prevPageButton.addEventListener('click', goToPreviousPage);
    nextPageButton.addEventListener('click', goToNextPage);
    
    // 监听滚动事件，改变导航栏样式
    window.addEventListener('scroll', handleScroll);
}

// 切换移动端菜单
function toggleMobileMenu() {
    mobileMenu.classList.toggle('block');
}

// 验证密码
async function validatePassword() {
    const enteredPassword = passwordInput.value;
    
    if (enteredPassword === CORRECT_PASSWORD) {
        // 密码正确，隐藏弹窗，显示主内容
        passwordModal.classList.add('hidden');
        showMainContent();
        
        // 加载并显示记录
        await loadAndDisplayRecords();
        
        // 清除错误提示
        passwordError.classList.add('hidden');
    } else {
        // 密码错误，显示错误提示
        passwordError.classList.remove('hidden');
        passwordInput.focus();
    }
}

// 隐藏主内容
function hideMainContent() {
    if (mainContent) mainContent.style.display = 'none';
    if (headerElement) headerElement.style.display = 'none';
    if (footerElement) footerElement.style.display = 'none';
}

// 显示主内容
function showMainContent() {
    if (mainContent) mainContent.style.display = 'block';
    if (headerElement) headerElement.style.display = 'block';
    if (footerElement) footerElement.style.display = 'block';
}

// 处理滚动事件
function handleScroll() {
    const header = document.querySelector('header');
    if (window.scrollY > 10) {
        header.classList.add('py-2', 'shadow-lg');
        header.classList.remove('py-3', 'shadow-md');
    } else {
        header.classList.add('py-3', 'shadow-md');
        header.classList.remove('py-2', 'shadow-lg');
    }
}

// 搜索记录
async function searchRecords() {
    const searchId = searchIdInput.value.trim().toLowerCase();
    
    // 显示加载状态
    recordsTableBody.innerHTML = '<tr><td colspan="8" class="px-4 py-8 text-center"><i class="fa fa-spinner fa-spin mr-2"></i> 搜索中...</td></tr>';
    paginationControls.classList.add('hidden');
    
    try {
        let allRecords;
        
        if (searchId === '') {
            // 如果搜索框为空，显示所有记录
            allRecords = await getBorrowRecords();
        } else {
            // 否则使用后端API进行搜索
            const response = await fetch(`${API_BASE_URL}/records/search?q=${encodeURIComponent(searchId)}`);
            if (!response.ok) {
                throw new Error('搜索失败');
            }
            allRecords = await response.json();
        }
        
        filteredRecords = allRecords;
        
        // 重置页码并显示结果
        currentPage = 1;
        displayRecords();
        
        // 显示搜索反馈
        showSearchFeedback(filteredRecords.length);
    } catch (error) {
        console.error('搜索记录错误:', error);
        showNotification('搜索失败，请稍后再试', 'error');
        recordsTableBody.innerHTML = '<tr><td colspan="8" class="px-4 py-8 text-center text-red-500">搜索失败，请稍后再试</td></tr>';
    }
}

// 显示通知消息
function showNotification(message, type = 'info') {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.className = `fixed bottom-4 right-4 px-4 py-3 rounded-lg shadow-lg max-w-xs z-50 animate-fade-in`;
    
    // 设置通知样式基于类型
    if (type === 'error') {
        notification.classList.add('bg-red-50', 'text-red-700', 'border-l-4', 'border-red-500');
    } else if (type === 'success') {
        notification.classList.add('bg-green-50', 'text-green-700', 'border-l-4', 'border-green-500');
    } else {
        notification.classList.add('bg-blue-50', 'text-blue-700', 'border-l-4', 'border-blue-500');
    }
    
    // 设置通知内容
    notification.innerHTML = `
        <div class="flex items-center">
            <i class="fa fa-${type === 'error' ? 'exclamation-circle' : type === 'success' ? 'check-circle' : 'info-circle'} mr-2"></i>
            <p>${message}</p>
        </div>
    `;
    
    // 添加到文档
    document.body.appendChild(notification);
    
    // 3秒后自动移除
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(-10px)';
        notification.style.transition = 'all 0.3s ease-out';
        
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// 显示搜索反馈
function showSearchFeedback(recordCount) {
    showNotification(`找到 ${recordCount} 条记录`, 'success');
}

// API基础URL
const API_BASE_URL = 'http://localhost:5000/api';

// 从后端获取所有借用记录
async function getBorrowRecords() {
    try {
        const response = await fetch(`${API_BASE_URL}/records`);
        if (!response.ok) {
            throw new Error('获取记录失败');
        }
        return await response.json();
    } catch (error) {
        console.error('获取记录错误:', error);
        showNotification('获取记录失败，请检查网络连接或稍后再试', 'error');
        return [];
    }
}

// 加载并显示记录
async function loadAndDisplayRecords() {
    // 显示加载状态
    recordsTableBody.innerHTML = '<tr><td colspan="8" class="px-4 py-8 text-center"><i class="fa fa-spinner fa-spin mr-2"></i> 加载中...</td></tr>';
    paginationControls.classList.add('hidden');
    
    try {
        filteredRecords = await getBorrowRecords();
        displayRecords();
    } catch (error) {
        console.error('加载记录错误:', error);
        recordsTableBody.innerHTML = '<tr><td colspan="8" class="px-4 py-8 text-center text-red-500">加载失败，请稍后再试</td></tr>';
    }
}

// 显示记录列表
function displayRecords() {
    // 按借用日期降序排序
    const sortedRecords = [...filteredRecords].sort((a, b) => 
        new Date(b.borrowDate) - new Date(a.borrowDate)
    );
    
    // 分页处理
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = startIndex + recordsPerPage;
    const paginatedRecords = sortedRecords.slice(startIndex, endIndex);
    
    // 更新记录总数显示
    totalRecords.textContent = sortedRecords.length;
    showingStart.textContent = sortedRecords.length > 0 ? startIndex + 1 : 0;
    showingEnd.textContent = Math.min(endIndex, sortedRecords.length);
    
    // 清空表格内容
    recordsTableBody.innerHTML = '';
    
    if (paginatedRecords.length === 0) {
        // 如果没有记录，显示提示信息
        const emptyRow = document.createElement('tr');
        emptyRow.innerHTML = `<td colspan="8" class="px-4 py-8 text-gray-500 text-center">暂无借用记录</td>`;
        recordsTableBody.appendChild(emptyRow);
        paginationControls.classList.add('hidden');
    } else {
        // 显示记录
        paginatedRecords.forEach(record => {
            const row = document.createElement('tr');
            row.className = 'table-row-hover transition-custom border-b';
            
            // 获取状态显示文本和样式
            const statusText = record.status === 'borrowed' ? '借用中' : '已归还';
            const statusClass = record.status === 'borrowed' ? 'text-amber-500' : 'text-green-500';
            
            // 创建表格行内容
            row.innerHTML = `
                <td class="px-4 py-3">${record.borrowerName}</td>
                <td class="px-4 py-3">${record.borrowerId}</td>
                <td class="px-4 py-3">${record.deviceName}</td>
                <td class="px-4 py-3">${record.deviceId}</td>
                <td class="px-4 py-3">${formatDate(record.borrowDate)}</td>
                <td class="px-4 py-3">${formatDate(record.expectedReturnDate)}</td>
                <td class="px-4 py-3">${record.returnDate ? formatDate(record.returnDate) : '-'}</td>
                <td class="px-4 py-3"><span class="font-medium ${statusClass}">${statusText}</span></td>
            `;
            
            // 添加点击查看详情的功能
            row.addEventListener('click', () => {
                showRecordDetails(record);
            });
            
            recordsTableBody.appendChild(row);
        });
        
        // 更新分页控制
        updatePaginationControls(sortedRecords.length);
    }
}

// 显示记录详情
function showRecordDetails(record) {
    // 创建详情弹窗
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4';
    
    // 构建设备状态描述
    const conditionMap = {
        'excellent': '完好无损',
        'good': '轻微磨损',
        'fair': '需要维护',
        'poor': '损坏需要维修'
    };
    const deviceCondition = record.deviceCondition ? conditionMap[record.deviceCondition] : '-';
    
    // 设置弹窗内容
    modal.innerHTML = `
        <div class="bg-white rounded-lg p-6 max-w-2xl w-full animate-fade-in">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-bold text-gray-800">记录详情</h3>
                <button id="close-modal" class="text-gray-400 hover:text-gray-600">
                    <i class="fa fa-times text-xl"></i>
                </button>
            </div>
            <div class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <p class="text-sm text-gray-500">借用者姓名</p>
                        <p class="font-medium">${record.borrowerName}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">借用者ID</p>
                        <p class="font-medium">${record.borrowerId}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">设备名称</p>
                        <p class="font-medium">${record.deviceName}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">设备编号</p>
                        <p class="font-medium">${record.deviceId}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">借用日期</p>
                        <p class="font-medium">${formatDate(record.borrowDate)}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">预计归还日期</p>
                        <p class="font-medium">${formatDate(record.expectedReturnDate)}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">实际归还日期</p>
                        <p class="font-medium">${record.returnDate ? formatDate(record.returnDate) : '-'}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">设备状态</p>
                        <p class="font-medium ${record.status === 'borrowed' ? 'text-amber-500' : 'text-green-500'}">
                            ${record.status === 'borrowed' ? '借用中' : `已归还 - ${deviceCondition}`}
                        </p>
                    </div>
                </div>
                <div>
                    <p class="text-sm text-gray-500">借用用途</p>
                    <p class="font-medium">${record.borrowPurpose}</p>
                </div>
                ${record.returnNotes ? `
                <div>
                    <p class="text-sm text-gray-500">归还备注</p>
                    <p class="font-medium">${record.returnNotes}</p>
                </div>
                ` : ''}
                <!-- 显示借用时的图片 -->
                ${record.image ? `
                <div>
                    <p class="text-sm text-gray-500">借用时设备照片</p>
                    <div class="mt-2 border border-gray-200 rounded-lg overflow-hidden">
                        <img src="${record.image}" alt="借用时设备照片" class="w-full h-auto max-h-64 object-contain">
                    </div>
                </div>
                ` : ''}
                <!-- 显示归还时的图片 -->
                ${record.returnImage ? `
                <div>
                    <p class="text-sm text-gray-500">归还时设备照片</p>
                    <div class="mt-2 border border-gray-200 rounded-lg overflow-hidden">
                        <img src="${record.returnImage}" alt="归还时设备照片" class="w-full h-auto max-h-64 object-contain">
                    </div>
                </div>
                ` : ''}
            </div>
        </div>
    `;
    
    // 添加到文档
    document.body.appendChild(modal);
    
    // 关闭弹窗
    const closeButton = modal.querySelector('#close-modal');
    closeButton.addEventListener('click', () => {
        modal.style.opacity = '0';
        setTimeout(() => {
            document.body.removeChild(modal);
        }, 300);
    });
    
    // 点击空白处关闭弹窗
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeButton.click();
        }
    });
}

// 更新分页控制
function updatePaginationControls(totalCount) {
    const totalPages = Math.ceil(totalCount / recordsPerPage);
    
    // 显示或隐藏分页控制
    if (totalPages > 1) {
        paginationControls.classList.remove('hidden');
    } else {
        paginationControls.classList.add('hidden');
    }
    
    // 更新上一页/下一页按钮状态
    prevPageButton.disabled = currentPage === 1;
    nextPageButton.disabled = currentPage === totalPages;
}

// 前往上一页
function goToPreviousPage() {
    if (currentPage > 1) {
        currentPage--;
        displayRecords();
    }
}

// 前往下一页
function goToNextPage() {
    const totalPages = Math.ceil(filteredRecords.length / recordsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        displayRecords();
    }
}

// 格式化日期
function formatDate(dateString) {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

// 添加一些模拟数据（首次加载时）
function addMockData() {
    const existingRecords = getBorrowRecords();
    
    // 如果没有现有记录，添加模拟数据
    if (existingRecords.length === 0) {
        const mockRecords = [
            {
                id: '1',
                borrowerName: '张三',
                borrowerId: 'EMP001',
                deviceName: '笔记本电脑',
                deviceId: 'DEV001',
                borrowDate: '2023-11-15',
                expectedReturnDate: '2023-11-20',
                borrowPurpose: '项目开发需要',
                image: null,
                returnDate: '2023-11-19',
                deviceCondition: 'good',
                returnNotes: '设备运行良好',
                status: 'returned',
                createdAt: '2023-11-15T09:00:00.000Z'
            },
            {
                id: '2',
                borrowerName: '李四',
                borrowerId: 'EMP002',
                deviceName: '投影仪',
                deviceId: 'DEV002',
                borrowDate: '2023-11-18',
                expectedReturnDate: '2023-11-22',
                borrowPurpose: '会议演示',
                image: null,
                returnDate: null,
                deviceCondition: null,
                returnNotes: null,
                status: 'borrowed',
                createdAt: '2023-11-18T14:30:00.000Z'
            },
            {
                id: '3',
                borrowerName: '王五',
                borrowerId: 'EMP003',
                deviceName: '数码相机',
                deviceId: 'DEV003',
                borrowDate: '2023-11-10',
                expectedReturnDate: '2023-11-15',
                borrowPurpose: '产品拍摄',
                image: null,
                returnDate: '2023-11-15',
                deviceCondition: 'excellent',
                returnNotes: '设备完好',
                status: 'returned',
                createdAt: '2023-11-10T10:15:00.000Z'
            },
            {
                id: '4',
                borrowerName: '赵六',
                borrowerId: 'EMP004',
                deviceName: '录音笔',
                deviceId: 'DEV004',
                borrowDate: '2023-11-05',
                expectedReturnDate: '2023-11-10',
                borrowPurpose: '会议记录',
                image: null,
                returnDate: '2023-11-08',
                deviceCondition: 'good',
                returnNotes: '正常使用',
                status: 'returned',
                createdAt: '2023-11-05T11:20:00.000Z'
            },
            {
                id: '5',
                borrowerName: '钱七',
                borrowerId: 'EMP005',
                deviceName: '打印机',
                deviceId: 'DEV005',
                borrowDate: '2023-11-20',
                expectedReturnDate: '2023-11-25',
                borrowPurpose: '文档打印',
                image: null,
                returnDate: null,
                deviceCondition: null,
                returnNotes: null,
                status: 'borrowed',
                createdAt: '2023-11-20T15:45:00.000Z'
            }
        ];
        
        localStorage.setItem('borrowRecords', JSON.stringify(mockRecords));
    }
}

// 当DOM加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    // 首先隐藏主内容
    hideMainContent();
    
    // 添加模拟数据（首次使用时）
    addMockData();
    
    // 初始化应用
    initApp();
});