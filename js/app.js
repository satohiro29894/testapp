// ECサイト メインアプリケーション
class ECApp {
    constructor() {
        this.products = [];
        this.cart = JSON.parse(localStorage.getItem('cart')) || [];
        this.orders = JSON.parse(localStorage.getItem('orders')) || [];
        this.currentSection = 'home';
        this.init();
    }

    // アプリケーション初期化
    async init() {
        await this.loadProducts();
        this.setupEventListeners();
        this.updateCartCount();
        this.showSection('home');
        this.renderProducts();
        this.renderOrders();
    }

    // 商品データを読み込み
    async loadProducts() {
        try {
            const response = await fetch('data/products.json');
            this.products = await response.json();
        } catch (error) {
            console.error('商品データの読み込みに失敗しました:', error);
            this.showNotification('商品データの読み込みに失敗しました', 'error');
        }
    }

    // イベントリスナーの設定
    setupEventListeners() {
        // ナビゲーション
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = e.target.getAttribute('href').substring(1);
                this.showSection(section);
            });
        });

        // カートアイコンクリック
        document.getElementById('cartIcon').addEventListener('click', () => {
            this.showCart();
        });

        // モーダル関連
        this.setupModalEvents();

        // カテゴリフィルター
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.filterProducts(e.target.dataset.category);
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        // カート関連
        document.getElementById('clearCart').addEventListener('click', () => {
            this.clearCart();
        });

        document.getElementById('checkoutBtn').addEventListener('click', () => {
            if (this.cart.length === 0) {
                this.showNotification('カートが空です', 'warning');
                return;
            }
            this.showCheckout();
        });

        // チェックアウトフォーム
        document.getElementById('checkoutForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.processOrder();
        });

        // キーボードショートカット
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
    }

    // モーダル関連のイベント設定
    setupModalEvents() {
        // カートモーダル
        document.getElementById('closeCart').addEventListener('click', () => {
            this.hideModal('cartModal');
        });

        // 商品詳細モーダル
        document.getElementById('closeProduct').addEventListener('click', () => {
            this.hideModal('productModal');
        });

        // チェックアウトモーダル
        document.getElementById('closeCheckout').addEventListener('click', () => {
            this.hideModal('checkoutModal');
        });

        document.getElementById('cancelCheckout').addEventListener('click', () => {
            this.hideModal('checkoutModal');
        });

        // モーダル外クリックで閉じる
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideModal(modal.id);
                }
            });
        });
    }

    // セクション表示切り替え
    showSection(sectionName) {
        // すべてのセクションを非表示
        document.querySelectorAll('section').forEach(section => {
            section.classList.remove('active');
        });

        // 指定されたセクションを表示
        const targetSection = document.getElementById(sectionName);
        if (targetSection) {
            targetSection.classList.add('active');
            this.currentSection = sectionName;
        }

        // ナビゲーションリンクのアクティブ状態更新
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${sectionName}`) {
                link.classList.add('active');
            }
        });
    }

    // 商品一覧の表示
    renderProducts(productsToRender = this.products) {
        const grid = document.getElementById('productsGrid');
        
        if (productsToRender.length === 0) {
            grid.innerHTML = '<div class="no-products">該当する商品が見つかりません。</div>';
            return;
        }

        grid.innerHTML = productsToRender.map(product => `
            <div class="product-card" data-id="${product.id}">
                <div class="product-image">${product.image}</div>
                <div class="product-info">
                    <h3 class="product-title">${product.name}</h3>
                    <p class="product-description">${product.description}</p>
                    <div class="product-price">¥${product.price.toLocaleString()}</div>
                    <div class="product-stock">在庫: ${product.stock}個</div>
                    <div class="product-actions">
                        <button class="btn btn-primary btn-small" onclick="app.addToCart(${product.id})">
                            <i class="fas fa-cart-plus"></i> カートに追加
                        </button>
                        <button class="btn btn-secondary btn-small" onclick="app.showProductDetail(${product.id})">
                            詳細
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    // 商品フィルタリング
    filterProducts(category) {
        let filteredProducts;
        if (category === 'all') {
            filteredProducts = this.products;
        } else {
            filteredProducts = this.products.filter(product => product.category === category);
        }
        this.renderProducts(filteredProducts);
    }

    // 商品詳細表示
    showProductDetail(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const modalContent = `
            <div class="product-detail">
                <div class="product-image-large">${product.image}</div>
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <div class="product-price-large">¥${product.price.toLocaleString()}</div>
                <div class="product-stock">在庫: ${product.stock}個</div>
                <div class="product-category">カテゴリ: ${this.getCategoryName(product.category)}</div>
                <button class="btn btn-primary" onclick="app.addToCart(${product.id}); app.hideModal('productModal');">
                    <i class="fas fa-cart-plus"></i> カートに追加
                </button>
            </div>
        `;

        document.getElementById('productModalContent').innerHTML = modalContent;
        this.showModal('productModal');
    }

    // カテゴリ名の取得
    getCategoryName(category) {
        const categories = {
            'electronics': '電子機器',
            'clothing': '衣類',
            'books': '書籍',
            'home': 'ホーム'
        };
        return categories[category] || category;
    }

    // カートに商品を追加
    addToCart(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        if (product.stock <= 0) {
            this.showNotification('在庫がありません', 'warning');
            return;
        }

        const existingItem = this.cart.find(item => item.id === productId);
        
        if (existingItem) {
            if (existingItem.quantity >= product.stock) {
                this.showNotification('在庫数を超えています', 'warning');
                return;
            }
            existingItem.quantity += 1;
        } else {
            this.cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                quantity: 1
            });
        }

        this.saveCart();
        this.updateCartCount();
        this.showNotification(`${product.name}をカートに追加しました`, 'success');
    }

    // カート表示
    showCart() {
        this.renderCart();
        this.showModal('cartModal');
    }

    // カート内容の表示
    renderCart() {
        const cartItems = document.getElementById('cartItems');
        const cartTotal = document.getElementById('cartTotal');

        if (this.cart.length === 0) {
            cartItems.innerHTML = '<div class="empty-cart">カートは空です</div>';
            cartTotal.textContent = '0';
            return;
        }

        cartItems.innerHTML = this.cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-image">${item.image}</div>
                <div class="cart-item-info">
                    <div class="cart-item-title">${item.name}</div>
                    <div class="cart-item-price">¥${item.price.toLocaleString()}</div>
                    <div class="quantity-controls">
                        <button class="quantity-btn" onclick="app.updateQuantity(${item.id}, -1)">-</button>
                        <span class="quantity-display">${item.quantity}</span>
                        <button class="quantity-btn" onclick="app.updateQuantity(${item.id}, 1)">+</button>
                    </div>
                </div>
                <button class="remove-item" onclick="app.removeFromCart(${item.id})">削除</button>
            </div>
        `).join('');

        const total = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        cartTotal.textContent = total.toLocaleString();
    }

    // 数量更新
    updateQuantity(productId, change) {
        const item = this.cart.find(item => item.id === productId);
        const product = this.products.find(p => p.id === productId);
        
        if (!item || !product) return;

        const newQuantity = item.quantity + change;

        if (newQuantity <= 0) {
            this.removeFromCart(productId);
            return;
        }

        if (newQuantity > product.stock) {
            this.showNotification('在庫数を超えています', 'warning');
            return;
        }

        item.quantity = newQuantity;
        this.saveCart();
        this.renderCart();
        this.updateCartCount();
    }

    // カートから商品を削除
    removeFromCart(productId) {
        this.cart = this.cart.filter(item => item.id !== productId);
        this.saveCart();
        this.renderCart();
        this.updateCartCount();
        this.showNotification('商品をカートから削除しました', 'success');
    }

    // カートを空にする
    clearCart() {
        if (this.cart.length === 0) {
            this.showNotification('カートは既に空です', 'warning');
            return;
        }

        if (confirm('カートを空にしますか？')) {
            this.cart = [];
            this.saveCart();
            this.renderCart();
            this.updateCartCount();
            this.showNotification('カートを空にしました', 'success');
        }
    }

    // カート数の更新
    updateCartCount() {
        const count = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        document.getElementById('cartCount').textContent = count;
    }

    // チェックアウト表示
    showCheckout() {
        this.renderCheckoutItems();
        this.hideModal('cartModal');
        this.showModal('checkoutModal');
    }

    // チェックアウト商品一覧の表示
    renderCheckoutItems() {
        const checkoutItems = document.getElementById('checkoutItems');
        const checkoutTotal = document.getElementById('checkoutTotal');

        checkoutItems.innerHTML = this.cart.map(item => `
            <div class="checkout-item">
                <span>${item.name} × ${item.quantity}</span>
                <span>¥${(item.price * item.quantity).toLocaleString()}</span>
            </div>
        `).join('');

        const total = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        checkoutTotal.textContent = total.toLocaleString();
    }

    // 注文処理
    processOrder() {
        const form = document.getElementById('checkoutForm');
        const formData = new FormData(form);

        if (this.cart.length === 0) {
            this.showNotification('カートが空です', 'error');
            return;
        }

        // 注文データ作成
        const order = {
            id: 'ORDER-' + Date.now(),
            date: new Date().toISOString(),
            customer: {
                name: formData.get('customerName'),
                email: formData.get('customerEmail'),
                phone: formData.get('customerPhone'),
                address: formData.get('customerAddress')
            },
            items: [...this.cart],
            total: this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
            status: 'confirmed'
        };

        // 在庫更新
        this.cart.forEach(cartItem => {
            const product = this.products.find(p => p.id === cartItem.id);
            if (product) {
                product.stock -= cartItem.quantity;
            }
        });

        // 注文を保存
        this.orders.unshift(order);
        localStorage.setItem('orders', JSON.stringify(this.orders));

        // カートをクリア
        this.cart = [];
        this.saveCart();
        this.updateCartCount();

        // モーダルを閉じて成功メッセージ
        this.hideModal('checkoutModal');
        this.showNotification('ご注文が確定しました。ありがとうございます！', 'success');

        // フォームリセット
        form.reset();

        // 商品一覧を更新（在庫反映）
        this.renderProducts();
        this.renderOrders();
    }

    // 注文履歴の表示
    renderOrders() {
        const ordersList = document.getElementById('ordersList');

        if (this.orders.length === 0) {
            ordersList.innerHTML = '<div class="no-orders">注文履歴がありません。</div>';
            return;
        }

        ordersList.innerHTML = this.orders.map(order => `
            <div class="order-item">
                <div class="order-header">
                    <div class="order-id">注文番号: ${order.id}</div>
                    <div class="order-date">${new Date(order.date).toLocaleDateString('ja-JP')}</div>
                </div>
                <div class="order-customer">
                    <strong>${order.customer.name}</strong> (${order.customer.email})
                </div>
                <div class="order-items">
                    ${order.items.map(item => `
                        <div class="order-item-detail">
                            <span>${item.name} × ${item.quantity}</span>
                            <span>¥${(item.price * item.quantity).toLocaleString()}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="order-total">合計: ¥${order.total.toLocaleString()}</div>
            </div>
        `).join('');
    }

    // カートをローカルストレージに保存
    saveCart() {
        localStorage.setItem('cart', JSON.stringify(this.cart));
    }

    // モーダル表示
    showModal(modalId) {
        document.getElementById(modalId).classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    // モーダル非表示
    hideModal(modalId) {
        document.getElementById(modalId).classList.remove('show');
        document.body.style.overflow = 'auto';
    }

    // すべてのモーダルを閉じる
    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('show');
        });
        document.body.style.overflow = 'auto';
    }

    // 通知表示
    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        const notificationText = document.getElementById('notificationText');

        notificationText.textContent = message;
        notification.className = `notification ${type} show`;

        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    // ローディング表示
    showLoading() {
        document.getElementById('loading').classList.add('show');
    }

    // ローディング非表示
    hideLoading() {
        document.getElementById('loading').classList.remove('show');
    }
}

// グローバル関数（HTMLから呼び出すため）
function showSection(sectionName) {
    app.showSection(sectionName);
}

// アプリケーション初期化
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new ECApp();
});