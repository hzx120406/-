// 设备借用与归还登记系统的JavaScript代码

// DOM元素引用
const mobileMenuButton = document.getElementById('mobile-menu-button');
const mobileMenu = document.getElementById('mobile-menu');
const borrowForm = document.getElementById('borrow-form');
const returnForm = document.getElementById('return-form');
const successModal = document.getElementById('success-modal');
const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');
const modalClose = document.getElementById('modal-close');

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
    
    // 模态框关闭
    modalClose.addEventListener('click', closeModal);
    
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
async function handleBorrowFormSubmit(e) {
    e.preventDefault();
    
    // 禁用提交按钮防止重复提交
    const submitButton = borrowForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.innerHTML;
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fa fa-spinner fa-spin mr-2"></i> 提交中...';
    
    try {
        // 获取表单数据
        const formData = new FormData(borrowForm);
        const borrowData = {
            borrowerName: formData.get('borrower-name'),
            borrowerId: formData.get('borrower-id'),
            deviceName: formData.get('device-name'),
            deviceId: formData.get('device-id'),
            borrowDate: formData.get('borrow-date'),
            expectedReturnDate: formData.get('expected-return-date'),
            borrowPurpose: formData.get('borrow-purpose'),
            image: borrowImageInput.files[0] ? borrowPreviewImg.src : null
        };
        
        // 保存到后端
        const savedRecord = await saveBorrowRecord(borrowData);
        
        if (savedRecord) {
            // 显示成功消息
            showModal('借用申请提交成功', '您的设备借用申请已成功提交，请妥善保管设备。');
            
            // 重置表单
            borrowForm.reset();
            borrowImagePreview.classList.add('hidden');
            borrowImageInput.value = '';
        }
    } catch (error) {
        console.error('提交借用表单错误:', error);
        showNotification('提交表单失败，请稍后再试', 'error');
    } finally {
        // 恢复按钮状态
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonText;
    }
}

// 处理归还表单提交
async function handleReturnFormSubmit(e) {
    e.preventDefault();
    
    // 禁用提交按钮防止重复提交
    const submitButton = returnForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.innerHTML;
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fa fa-spinner fa-spin mr-2"></i> 提交中...';
    
    try {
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
        const updated = await updateReturnRecord(returnData);
        
        if (updated) {
            // 显示成功消息
            showModal('归还登记成功', '设备已成功归还，感谢您的使用。');
            
            // 重置表单
            returnForm.reset();
            returnImagePreview.classList.add('hidden');
            returnImageInput.value = '';
        } else {
            showNotification('未找到对应的借用记录，请检查ID是否正确', 'error');
        }
    } catch (error) {
        console.error('提交归还表单错误:', error);
        showNotification('提交表单失败，请稍后再试', 'error');
    } finally {
        // 恢复按钮状态
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonText;
    }
}

// API基础URL
const API_BASE_URL = 'http://localhost:5000/api';

// 保存借用记录到后端
async function saveBorrowRecord(record) {
    try {
        const response = await fetch(`${API_BASE_URL}/records`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(record)
        });
        if (!response.ok) {
            throw new Error('保存记录失败');
        }
        return await response.json();
    } catch (error) {
        console.error('保存记录错误:', error);
        showNotification('保存记录失败，请检查网络连接或稍后再试', 'error');
        return null;
    }
}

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
        return [];
    }
}

// 更新归还记录
async function updateReturnRecord(returnData) {
    try {
        // 先查找匹配的借用记录
        const findResponse = await fetch(`${API_BASE_URL}/records/find?borrowerId=${encodeURIComponent(returnData.borrowerId)}&deviceId=${encodeURIComponent(returnData.deviceId)}`);
        
        if (findResponse.status === 404) {
            // 没有找到匹配的记录
            return false;
        }
        
        if (!findResponse.ok) {
            throw new Error('查找记录失败');
        }
        
        const record = await findResponse.json();
        
        // 更新记录
        const updateResponse = await fetch(`${API_BASE_URL}/records/${record.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(returnData)
        });
        
        if (!updateResponse.ok) {
            throw new Error('更新记录失败');
        }
        
        return true;
    } catch (error) {
        console.error('更新记录错误:', error);
        showNotification('更新记录失败，请检查网络连接或稍后再试', 'error');
        return false;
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