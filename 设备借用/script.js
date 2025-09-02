// 设备借用登记系统的JavaScript代码

// DOM元素引用
const mobileMenuButton = document.getElementById('mobile-menu-button');
const mobileMenu = document.getElementById('mobile-menu');
const borrowForm = document.getElementById('borrow-form');
const returnForm = document.getElementById('return-form');
const searchRecordsButton = document.getElementById('search-records');
const searchIdInput = document.getElementById('search-id');
const recordsTableBody = document.getElementById('records-table-body');
const paginationControls = document.getElementById('pagination-controls');
const successModal = document.getElementById('success-modal');
const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');
const modalClose = document.getElementById('modal-close');
const prevPageButton = document.getElementById('prev-page');
const nextPageButton = document.getElementById('next-page');
const showingStart = document.getElementById('showing-start');
const showingEnd = document.getElementById('showing-end');
const totalRecords = document.getElementById('total-records');

// 图片上传相关元素
const borrowImageUploadArea = document.getElementById('borrow-image-upload-area');
const borrowImageInput = document.getElementById('borrow-image');
const borrowImagePreview = document.getElementById('borrow-image-preview');
const borrowPreviewImg = document.getElementById('borrow-preview-img');
const borrowRemoveImage = document.getElementById('borrow-remove-image');

const returnImageUploadArea = document.getElementById('return-image-upload-area');
const returnImageInput = document.getElementById('return-image');
const returnImagePreview = document.getElementById('return-image-preview');
const returnPreviewImg = document.getElementById('return-preview-img');
const returnRemoveImage = document.getElementById('return-remove-image');

// 全局变量
let currentPage = 1;
const recordsPerPage = 5;
let filteredRecords = [];

// 初始化应用
function initApp() {
    // 设置今天的日期为默认日期
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('borrow-date').value = today;
    document.getElementById('return-date').value = today;
    
    // 默认设置预计归还日期为明天
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('expected-return-date').value = tomorrow.toISOString().split('T')[0];
    
    // 绑定事件监听器
    bindEventListeners();
    
    // 加载并显示记录
    loadAndDisplayRecords();
}

// 绑定所有事件监听器
function bindEventListeners() {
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
    
    // 借用表单提交
    borrowForm.addEventListener('submit', handleBorrowFormSubmit);
    
    // 归还表单提交
    returnForm.addEventListener('submit', handleReturnFormSubmit);
    
    // 搜索记录
    searchRecordsButton.addEventListener('click', searchRecords);
    searchIdInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchRecords();
        }
    });
    
    // 模态框关闭
    modalClose.addEventListener('click', closeModal);
    
    // 分页控制
    prevPageButton.addEventListener('click', goToPreviousPage);
    nextPageButton.addEventListener('click', goToNextPage);
    
    // 图片上传事件
    setupImageUpload(borrowImageUploadArea, borrowImageInput, borrowImagePreview, borrowPreviewImg, borrowRemoveImage);
    setupImageUpload(returnImageUploadArea, returnImageInput, returnImagePreview, returnPreviewImg, returnRemoveImage);
    
    // 监听滚动事件，改变导航栏样式
    window.addEventListener('scroll', handleScroll);
}

// 切换移动端菜单
function toggleMobileMenu() {
    mobileMenu.classList.toggle('block');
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

// 设置图片上传功能
function setupImageUpload(uploadArea, fileInput, previewContainer, previewImg, removeButton) {
    // 点击上传区域触发文件选择
    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });
    
    // 拖拽上传
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('border-primary');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('border-primary');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('border-primary');
        
        if (e.dataTransfer.files.length) {
            fileInput.files = e.dataTransfer.files;
            handleFileUpload(fileInput.files[0], previewContainer, previewImg);
        }
    });
    
    // 文件选择变化
    fileInput.addEventListener('change', () => {
        if (fileInput.files.length) {
            handleFileUpload(fileInput.files[0], previewContainer, previewImg);
        }
    });
    
    // 移除图片
    removeButton.addEventListener('click', () => {
        previewContainer.classList.add('hidden');
        fileInput.value = '';
    });
}

// 处理文件上传并显示预览
function handleFileUpload(file, previewContainer, previewImg) {
    // 检查文件类型
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        showNotification('请上传JPG、PNG或WEBP格式的图片', 'error');
        return;
    }
    
    // 检查文件大小（5MB）
    if (file.size > 5 * 1024 * 1024) {
        showNotification('图片大小不能超过5MB', 'error');
        return;
    }
    
    // 读取文件并显示预览
    const reader = new FileReader();
    reader.onload = (e) => {
        previewImg.src = e.target.result;
        previewContainer.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
}

// 处理借用表单提交
function handleBorrowFormSubmit(e) {
    e.preventDefault();
    
    // 获取表单数据
    const formData = new FormData(borrowForm);
    const borrowData = {
        id: Date.now().toString(), // 生成唯一ID
        borrowerName: formData.get('borrower-name'),
        borrowerId: formData.get('borrower-id'),
        deviceName: formData.get('device-name'),
        deviceId: formData.get('device-id'),
        borrowDate: formData.get('borrow-date'),
        expectedReturnDate: formData.get('expected-return-date'),
        borrowPurpose: formData.get('borrow-purpose'),
        image: borrowImageInput.files[0] ? borrowPreviewImg.src : null,
        returnDate: null,
        deviceCondition: null,
        returnNotes: null,
        status: 'borrowed', // 借用中状态
        createdAt: new Date().toISOString()
    };
    
    // 保存到本地存储
    saveBorrowRecord(borrowData);
    
    // 显示成功消息
    showModal('借用申请提交成功', '您的设备借用申请已成功提交，请妥善保管设备。');
    
    // 重置表单
    borrowForm.reset();
    borrowImagePreview.classList.add('hidden');
    borrowImageInput.value = '';
    
    // 重新加载记录
    loadAndDisplayRecords();
}

// 处理归还表单提交
function handleReturnFormSubmit(e) {
    e.preventDefault();
    
    // 获取表单数据
    const formData = new FormData(returnForm);
    const returnData = {
        borrowerId: formData.get('return-borrower-id'),
        deviceId: formData.get('return-device-id'),
        returnDate: formData.get('return-date'),
        deviceCondition: formData.get('device-condition'),
        returnNotes: formData.get('return-notes'),
        image: returnImageInput.files[0] ? returnPreviewImg.src : null
    };
    
    // 更新借用记录
    const updated = updateReturnRecord(returnData);
    
    if (updated) {
        // 显示成功消息
        showModal('归还登记成功', '设备已成功归还，感谢您的使用。');
        
        // 重置表单
        returnForm.reset();
        returnImagePreview.classList.add('hidden');
        returnImageInput.value = '';
        
        // 重新加载记录
        loadAndDisplayRecords();
    } else {
        showNotification('未找到对应的借用记录，请检查ID是否正确', 'error');
    }
}

// 保存借用记录到本地存储
function saveBorrowRecord(record) {
    const records = getBorrowRecords();
    records.push(record);
    localStorage.setItem('borrowRecords', JSON.stringify(records));
}

// 从本地存储获取所有借用记录
function getBorrowRecords() {
    const records = localStorage.getItem('borrowRecords');
    return records ? JSON.parse(records) : [];
}

// 更新归还记录
function updateReturnRecord(returnData) {
    const records = getBorrowRecords();
    const index = records.findIndex(record => 
        record.borrowerId === returnData.borrowerId && 
        record.deviceId === returnData.deviceId && 
        record.status === 'borrowed'
    );
    
    if (index !== -1) {
        records[index].returnDate = returnData.returnDate;
        records[index].deviceCondition = returnData.deviceCondition;
        records[index].returnNotes = returnData.returnNotes;
        if (returnData.image) {
            records[index].returnImage = returnData.image;
        }
        records[index].status = 'returned'; // 更新状态为已归还
        
        localStorage.setItem('borrowRecords', JSON.stringify(records));
        return true;
    }
    
    return false;
}

// 搜索记录
function searchRecords() {
    const searchId = searchIdInput.value.trim().toLowerCase();
    const allRecords = getBorrowRecords();
    
    if (searchId === '') {
        // 如果搜索框为空，显示所有记录
        filteredRecords = allRecords;
    } else {
        // 否则根据ID搜索
        filteredRecords = allRecords.filter(record => 
            record.borrowerId.toLowerCase().includes(searchId) || 
            record.deviceId.toLowerCase().includes(searchId)
        );
    }
    
    // 重置页码并显示结果
    currentPage = 1;
    displayRecords();
}

// 加载并显示记录
function loadAndDisplayRecords() {
    filteredRecords = getBorrowRecords();
    displayRecords();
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
            row.className = 'hover:bg-gray-50 transition-custom border-b';
            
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
            
            recordsTableBody.appendChild(row);
        });
        
        // 更新分页控制
        updatePaginationControls(sortedRecords.length);
    }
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

// 显示模态框
function showModal(title, message) {
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    successModal.classList.remove('hidden');
    
    // 添加动画类
    setTimeout(() => {
        successModal.querySelector('div').classList.add('animate-fade-in');
    }, 10);
}

// 关闭模态框
function closeModal() {
    successModal.classList.add('hidden');
    
    // 移除动画类，以便下次显示时重新触发
    setTimeout(() => {
        successModal.querySelector('div').classList.remove('animate-fade-in');
    }, 300);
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
            <i class="fa ${type === 'error' ? 'fa-exclamation-circle' : type === 'success' ? 'fa-check-circle' : 'fa-info-circle'} mr-2"></i>
            <p>${message}</p>
        </div>
    `;
    
    // 添加到文档
    document.body.appendChild(notification);
    
    // 3秒后自动移除
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(10px)';
        notification.style.transition = 'all 0.3s ease-out';
        
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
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
            }
        ];
        
        localStorage.setItem('borrowRecords', JSON.stringify(mockRecords));
    }
}

// 当DOM加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    // 添加模拟数据（首次使用时）
    addMockData();
    
    // 初始化应用
    initApp();
});