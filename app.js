/* ==========================================================================
   진짜 편한 가계부 (Smart Pocket Ledger) - Application Logic
   ========================================================================== */

// 1. 애플리케이션 전역 상태 관리
let state = {
    transactions: [],
    budget: 1000000, // 기본 예산: 100만 원
    categories: {
        expense: ['식비', '교통', '쇼핑', '문화생활', '주거/통신', '기타', '대출상환'],
        income: ['월급', '부수입', '용돈', '기타'],
        invest: ['주식', '펀드/ETF', '가상자산', '예적금', '기타']
    },
    currentType: 'expense', // 등록 폼 현재 타입 (지출/수입)
    categoryManageType: 'expense', // 카테고리 설정 모달 현재 타입
    loans: [],
    repayments: [],
    investments: [], // 투자 내역 목록
    calendarYear: new Date().getFullYear(),
    calendarMonth: new Date().getMonth(),
    selectedDateStr: '' // YYYY-MM-DD 형식
};

// Chart.js 인스턴스 전역 변수
let charts = {
    expenseDoughnut: null,
    incomeDoughnut: null,
    investmentDoughnut: null,
    monthlyBar: null
};

// 카테고리별 매핑 아이콘 & 색상 클래스
const categoryConfigs = {
    '식비': { icon: 'fa-utensils', class: 'cat-dining' },
    '교통': { icon: 'fa-bus', class: 'cat-transport' },
    '쇼핑': { icon: 'fa-bag-shopping', class: 'cat-shopping' },
    '문화생활': { icon: 'fa-clapperboard', class: 'cat-culture' },
    '주거/통신': { icon: 'fa-house-chimney', class: 'cat-housing' },
    '기타': { icon: 'fa-coins', class: 'cat-others' },
    '월급': { icon: 'fa-briefcase', class: 'cat-salary' },
    '부수입': { icon: 'fa-arrow-trend-up', class: 'cat-salary' },
    '용돈': { icon: 'fa-gift', class: 'cat-allowance' },
    'default': { icon: 'fa-wallet', class: 'cat-others' }
};

// 스마트 재정 위트 문구 목록
const financialQuotes = [
    "소비는 감정이다. 필요한 것(Need)과 원하는 것(Want)을 구분해 보세요.",
    "티끌 모아 태산! 오늘 절약한 커피 한 잔이 미래의 자산이 됩니다.",
    "예산 수립은 돈에게 어디로 갈지 명령하는 것입니다.",
    "지출을 기록하는 것만으로도 충동 소비의 30%가 줄어듭니다.",
    "가장 좋은 저축 방법은 쓰고 남은 돈을 저축하는 것이 아니라, 저축하고 남은 돈을 쓰는 것입니다.",
    "부(富)는 수입의 크기보다 지출을 통제하는 지혜에서 시작됩니다.",
    "돈을 잘 쓰는 것도 예술입니다. 가치 있는 곳에 예산을 집중하세요."
];

// 2. 초기 로드 및 셋업
document.addEventListener("DOMContentLoaded", () => {
    initApp();
});

function initApp() {
    loadLocalStorage();
    
    // 로컬 스토리지에 데이터가 전혀 없으면 아름다운 시뮬레이션용 목(Mock) 데이터 로드
    if (state.transactions.length === 0) {
        generateMockData();
        generateMockLoanData();
        generateMockInvestmentData();
        saveLocalStorage();
    }

    setTodayDate();
    initDateFilters();
    updateLiveDate();
    setupInputFormatters();
    
    // 달력 날짜 초기화 (오늘 기준)
    state.calendarYear = new Date().getFullYear();
    state.calendarMonth = new Date().getMonth();
    state.selectedDateStr = formatDateString(new Date());

    // 화면 정보 렌더링
    renderAll();
    
    // 랜덤 명언 배치
    setRandomQuote();
}

// 3. 로컬 스토리지 동기화
function loadLocalStorage() {
    const storedState = localStorage.getItem("smart_ledger_state");
    if (storedState) {
        try {
            const parsed = JSON.parse(storedState);
            if (parsed.transactions) state.transactions = parsed.transactions;
            if (parsed.budget) state.budget = Number(parsed.budget);
            if (parsed.categories) state.categories = parsed.categories;
            state.loans = parsed.loans || [];
            state.repayments = parsed.repayments || [];
            state.investments = parsed.investments || [];
        } catch (e) {
            console.error("로컬 스토리지 데이터를 읽는데 실패했습니다.", e);
        }
    }
}

function saveLocalStorage() {
    localStorage.setItem("smart_ledger_state", JSON.stringify({
        transactions: state.transactions,
        budget: state.budget,
        categories: state.categories,
        loans: state.loans,
        repayments: state.repayments,
        investments: state.investments
    }));
}

// 4. 목(Mock) 데이터 생성 모듈
function generateMockData() {
    const today = new Date();
    const mockList = [];
    
    // 카테고리별 거래 내역 더미 생성 (과거 30일 범위)
    const templates = [
        { type: 'income', category: '월급', amount: 3200000, memo: '5월 정기 급여', dayOffset: -15 },
        { type: 'income', category: '용돈', amount: 150000, memo: '부모님 용돈 지원', dayOffset: -8 },
        { type: 'income', category: '부수입', amount: 85000, memo: '중고나라 안 쓰는 물건 판매', dayOffset: -3 },
        { type: 'expense', category: '식비', amount: 12000, memo: '점심 식사 (순대국밥)', dayOffset: 0 },
        { type: 'expense', category: '식비', amount: 48000, memo: '친구와 저녁 삼겹살', dayOffset: -1 },
        { type: 'expense', category: '교통', amount: 55000, memo: '지하철/버스 후불 교통카드', dayOffset: -2 },
        { type: 'expense', category: '쇼핑', amount: 89000, memo: '여름용 반팔 티셔츠 구매', dayOffset: -4 },
        { type: 'expense', category: '문화생활', amount: 15000, memo: '넷플릭스 월간 구독', dayOffset: -5 },
        { type: 'expense', category: '식비', amount: 5800, memo: '스타벅스 아이스 아메리카노', dayOffset: -5 },
        { type: 'expense', category: '주거/통신', amount: 67000, memo: '알뜰폰 통신 요금 납부', dayOffset: -10 },
        { type: 'expense', category: '쇼핑', amount: 42000, memo: '필수 생필품 마트 장보기', dayOffset: -11 },
        { type: 'expense', category: '식비', amount: 35000, memo: '치킨 배달 주문', dayOffset: -12 },
        { type: 'expense', category: '문화생활', amount: 28000, memo: 'CGV 영화 관람 & 팝콘', dayOffset: -14 },
        { type: 'expense', category: '교통', amount: 18000, memo: '원거리 이동 KTX 편도', dayOffset: -18 },
        { type: 'expense', category: '기타', amount: 5000, memo: '편의점 비상약 구매', dayOffset: -20 },
        { type: 'expense', category: '식비', amount: 9500, memo: '회사 근처 뚝배기 불고기', dayOffset: -6 },
        { type: 'expense', category: '쇼핑', amount: 110000, memo: '스니커즈 운동화 할인 특가', dayOffset: -7 },
        { type: 'expense', category: '식비', amount: 6500, memo: '디저트 카페 마카롱', dayOffset: -7 },
        { type: 'income', category: '부수입', amount: 50000, memo: '블로그 원고료 입금', dayOffset: -25 }
    ];

    templates.forEach((t, index) => {
        const itemDate = new Date();
        itemDate.setDate(today.getDate() + t.dayOffset);
        
        mockList.push({
            id: `mock-${Date.now()}-${index}`,
            type: t.type,
            date: formatDateString(itemDate),
            amount: t.amount,
            category: t.category,
            memo: t.memo
        });
    });

    state.transactions = mockList;
}

// 5. 렌더링 및 UI 업데이트 Orchestrator
function renderAll() {
    renderCategoryDropdowns();
    updateDashboard();
    updateMiniTodayStats();
    applyFilters(); // 필터 적용하면서 테이블 및 요약 갱신
    renderLoanTab(); // 대출 화면 렌더링 추가
    renderCalendar(); // 달력 화면 렌더링 추가
    renderInvestTab(); // 투자 화면 렌더링 추가
}

// 대시보드 요약 지표 및 예산 상태 바 업데이트
function updateDashboard() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    // 이번 달 데이터 필터링
    const thisMonthTx = state.transactions.filter(t => {
        const d = new Date(t.date);
        return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    });

    let totalIncome = 0;
    let totalExpense = 0;

    thisMonthTx.forEach(t => {
        if (t.type === 'income') totalIncome += t.amount;
        else if (t.type === 'expense') totalExpense += t.amount;
    });

    const netBalance = totalIncome - totalExpense;

    // 요약 카드 텍스트 반영
    document.getElementById("dash-balance").innerText = formatWon(netBalance);
    document.getElementById("dash-income").innerText = formatWon(totalIncome);
    document.getElementById("dash-expense").innerText = formatWon(totalExpense);
    
    // 부드러운 상태 색상 변경을 위해 마이너스 통장인 경우 마이너스 클래스 추가
    const balanceCard = document.querySelector(".balance-card");
    const balanceText = document.getElementById("dash-balance");
    if (netBalance < 0) {
        balanceText.style.color = "var(--expense)";
    } else {
        balanceText.style.color = "var(--text-primary)";
    }

    // 한 달 예산 게이지바 계산
    const budgetAmount = state.budget;
    document.getElementById("budget-amount-display").innerText = formatWon(budgetAmount);

    let progressPercent = 0;
    if (budgetAmount > 0) {
        progressPercent = Math.min((totalExpense / budgetAmount) * 100, 100);
    }
    
    const progressBar = document.getElementById("budget-progress-bar");
    progressBar.style.width = `${progressPercent}%`;

    // 예산 소진 수준에 따른 바 색상 변경 (초록 -> 주황 -> 빨강)
    if (progressPercent >= 90) {
        progressBar.style.background = "var(--expense-gradient)";
    } else if (progressPercent >= 70) {
        progressBar.style.background = "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)";
    } else {
        progressBar.style.background = "var(--primary-gradient)";
    }

    // 예산 풋터 지표 반영
    const remainingBudget = budgetAmount - totalExpense;
    const remainingText = document.getElementById("budget-remaining-text");
    if (remainingBudget >= 0) {
        remainingText.innerText = `남은 예산: ${formatWon(remainingBudget)}`;
        remainingText.style.color = "var(--text-secondary)";
    } else {
        remainingText.innerText = `예산 초과: ${formatWon(Math.abs(remainingBudget))}`;
        remainingText.style.color = "var(--expense)";
    }
    
    document.getElementById("budget-percent-text").innerText = `${progressPercent.toFixed(1)}% 사용`;

    // 총 투자금 계산 및 반영
    const investments = state.investments || [];
    const totalInvestment = investments.reduce((sum, item) => sum + item.amount, 0);
    const dashInvestmentEl = document.getElementById("dash-investment");
    if (dashInvestmentEl) {
        dashInvestmentEl.innerText = formatWon(totalInvestment);
    }
}

// 등록 탭 우측 미니 정산 카드 업데이트
function updateMiniTodayStats() {
    const todayStr = formatDateString(new Date());
    const todayTx = state.transactions.filter(t => t.date === todayStr);

    let todayIncome = 0;
    let todayExpense = 0;

    todayTx.forEach(t => {
        if (t.type === 'income') todayIncome += t.amount;
        else if (t.type === 'expense') todayExpense += t.amount;
    });

    document.getElementById("mini-today-income").innerText = formatWon(todayIncome);
    document.getElementById("mini-today-expense").innerText = formatWon(todayExpense);
}

// 6. 카테고리 셀렉트 채우기 및 관리
function renderCategoryDropdowns() {
    const categorySelect = document.getElementById("category");
    const filterCategorySelect = document.getElementById("filter-category");
    
    // 선택값 유지용 백업
    const currentSelected = categorySelect.value;
    const currentFilterSelected = filterCategorySelect.value;

    // 1) 등록 폼 카테고리
    categorySelect.innerHTML = `<option value="">-- 선택 --</option>`;
    const activeCategories = state.categories[state.currentType];
    activeCategories.forEach(cat => {
        const option = document.createElement("option");
        option.value = cat;
        option.innerText = cat;
        categorySelect.appendChild(option);
    });

    if (activeCategories.includes(currentSelected)) {
        categorySelect.value = currentSelected;
    }

    // 2) 조회 탭 필터 카테고리 (수입+지출 전체)
    filterCategorySelect.innerHTML = `<option value="all">🔍 전체 카테고리</option>`;
    const allUniqueCats = Array.from(new Set([...state.categories.expense, ...state.categories.income]));
    allUniqueCats.forEach(cat => {
        const option = document.createElement("option");
        option.value = cat;
        option.innerText = cat;
        filterCategorySelect.appendChild(option);
    });

    filterCategorySelect.value = currentFilterSelected || 'all';
}

// 7. 실시간 숫자 및 한글 편의성 포맷터 구현
function setupInputFormatters() {
    const amountInput = document.getElementById("amount");
    const budgetInput = document.getElementById("budget-input");

    // 등록 폼 금액 인풋 포맷팅
    amountInput.addEventListener("input", (e) => {
        let value = e.target.value.replace(/[^0-9]/g, "");
        if (value) {
            amountInput.value = Number(value).toLocaleString();
            document.getElementById("amount-korean-helper").innerText = convertToKoreanWord(Number(value)) + " 원";
        } else {
            amountInput.value = "";
            document.getElementById("amount-korean-helper").innerText = "0 원";
        }
    });

    // 예산 변경 모달 인풋 포맷팅
    budgetInput.addEventListener("input", (e) => {
        let value = e.target.value.replace(/[^0-9]/g, "");
        if (value) {
            budgetInput.value = Number(value).toLocaleString();
            document.getElementById("budget-korean-helper").innerText = convertToKoreanWord(Number(value)) + " 원";
        } else {
            budgetInput.value = "";
            document.getElementById("budget-korean-helper").innerText = "0 원";
        }
    });

    // 대출 금액 및 상환 금액 실시간 포맷터 연동
    const loanPrincipalInput = document.getElementById("loan-principal");
    const repayPrincipalInput = document.getElementById("repay-principal");
    const repayInterestInput = document.getElementById("repay-interest");

    if (loanPrincipalInput) {
        loanPrincipalInput.addEventListener("input", (e) => {
            let value = e.target.value.replace(/[^0-9]/g, "");
            if (value) {
                loanPrincipalInput.value = Number(value).toLocaleString();
                document.getElementById("loan-principal-korean-helper").innerText = convertToKoreanWord(Number(value)) + " 원";
            } else {
                loanPrincipalInput.value = "";
                document.getElementById("loan-principal-korean-helper").innerText = "0 원";
            }
        });
    }

    if (repayPrincipalInput) {
        repayPrincipalInput.addEventListener("input", (e) => {
            let value = e.target.value.replace(/[^0-9]/g, "");
            if (value) {
                repayPrincipalInput.value = Number(value).toLocaleString();
                document.getElementById("repay-principal-korean-helper").innerText = convertToKoreanWord(Number(value)) + " 원";
            } else {
                repayPrincipalInput.value = "";
                document.getElementById("repay-principal-korean-helper").innerText = "0 원";
            }
        });
    }

    if (repayInterestInput) {
        repayInterestInput.addEventListener("input", (e) => {
            let value = e.target.value.replace(/[^0-9]/g, "");
            if (value) {
                repayInterestInput.value = Number(value).toLocaleString();
                document.getElementById("repay-interest-korean-helper").innerText = convertToKoreanWord(Number(value)) + " 원";
            } else {
                repayInterestInput.value = "";
                document.getElementById("repay-interest-korean-helper").innerText = "0 원";
            }
        });
    }

    // 투자금 금액 실시간 포맷터 연동
    const investAmountInput = document.getElementById("invest-amount");
    if (investAmountInput) {
        investAmountInput.addEventListener("input", (e) => {
            let value = e.target.value.replace(/[^0-9]/g, "");
            if (value) {
                investAmountInput.value = Number(value).toLocaleString();
                document.getElementById("invest-amount-korean-helper").innerText = convertToKoreanWord(Number(value)) + " 원";
            } else {
                investAmountInput.value = "";
                document.getElementById("invest-amount-korean-helper").innerText = "0 원";
            }
        });
    }

    // 투자 관리 탭 투자 금액 실시간 포맷터 연동
    const tabInvestAmountInput = document.getElementById("tab-invest-amount");
    if (tabInvestAmountInput) {
        tabInvestAmountInput.addEventListener("input", (e) => {
            let value = e.target.value.replace(/[^0-9]/g, "");
            if (value) {
                tabInvestAmountInput.value = Number(value).toLocaleString();
                document.getElementById("tab-invest-amount-korean-helper").innerText = convertToKoreanWord(Number(value)) + " 원";
            } else {
                tabInvestAmountInput.value = "";
                document.getElementById("tab-invest-amount-korean-helper").innerText = "0 원";
            }
        });
    }
}

// 숫자를 한국인 정서에 맞게 "억/만" 단위 한글로 표현하는 헬퍼 함수
function convertToKoreanWord(num) {
    if (!num) return "0";
    if (num < 10000) return num.toLocaleString();
    
    let result = [];
    const uk = Math.floor(num / 100000000);
    const man = Math.floor((num % 100000000) / 10000);
    const rest = num % 10000;

    if (uk > 0) result.push(`${uk}억`);
    if (man > 0) result.push(`${man}만`);
    if (rest > 0 && uk === 0) result.push(`${rest}`);

    return result.join(" ");
}

// 8. 날짜 제어 유틸리티
function setTodayDate() {
    const todayStr = formatDateString(new Date());
    document.getElementById("date").value = todayStr;
}

function initDateFilters() {
    const today = new Date();
    // 조회 탭 초기 기본값: 이번 달 1일 ~ 오늘
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    
    document.getElementById("filter-start").value = formatDateString(firstDay);
    document.getElementById("filter-end").value = formatDateString(today);
}

function updateLiveDate() {
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const date = String(now.getDate()).padStart(2, '0');
    const day = days[now.getDay()];
    
    document.getElementById("live-date").innerText = `${year}. ${month}. ${date} (${day})`;
}

// 9. 탭 전환 처리
function switchTab(tabId) {
    // 탭 콘텐츠 토글
    document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
    const tabEl = document.getElementById(tabId);
    if (tabEl) tabEl.classList.add("active");

    // 탭 버튼 토글
    document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));
    
    let activeBtnId = "tab-btn-register";
    if (tabId === "list") activeBtnId = "tab-btn-list";
    if (tabId === "chart") activeBtnId = "tab-btn-chart";
    if (tabId === "loan") activeBtnId = "tab-btn-loan";
    if (tabId === "calendar") activeBtnId = "tab-btn-calendar";
    if (tabId === "invest-manage") activeBtnId = "tab-btn-invest-manage";
    
    const activeBtn = document.getElementById(activeBtnId);
    if (activeBtn) activeBtn.classList.add("active");

    // 특정 탭 이동 시 보조 액션 트리거
    if (tabId === "chart") {
        setTimeout(renderCharts, 50); // 차트 탭 이동 시 캔버스 사이즈 조절 및 렌더링
    }
    if (tabId === "list") {
        applyFilters();
    }
    if (tabId === "loan") {
        renderLoanTab();
    }
    if (tabId === "calendar") {
        renderCalendar();
    }
    if (tabId === "invest-manage") {
        renderInvestTab();
    }
}

// 10. 수입 / 지출 유형 버튼 선택 처리
function setType(type) {
    state.currentType = type;
    
    const btnExpense = document.getElementById("btn-type-expense");
    const btnIncome = document.getElementById("btn-type-income");
    const btnInvest = document.getElementById("btn-type-invest");

    const categoryGroup = document.getElementById("category-form-group");
    const categorySelect = document.getElementById("category");
    const memoLabel = document.getElementById("memo-label");
    const memoInput = document.getElementById("memo");

    btnExpense.classList.remove("selected");
    btnIncome.classList.remove("selected");
    if (btnInvest) btnInvest.classList.remove("selected");

    if (type === 'expense') {
        btnExpense.classList.add("selected");
        if (categoryGroup) categoryGroup.style.display = "";
        if (categorySelect) categorySelect.required = true;
        if (memoLabel) memoLabel.innerText = "카테고리";
        if (memoLabel) memoLabel.innerHTML = '카테고리'; // 복원
        if (memoLabel) memoLabel.innerText = "메모 (선택)";
        if (memoInput) {
            memoInput.placeholder = "구체적인 사용 내역을 적어보세요";
            memoInput.required = false;
        }
    } else if (type === 'income') {
        btnIncome.classList.add("selected");
        if (categoryGroup) categoryGroup.style.display = "";
        if (categorySelect) categorySelect.required = true;
        if (memoLabel) memoLabel.innerText = "메모 (선택)";
        if (memoInput) {
            memoInput.placeholder = "구체적인 사용 내역을 적어보세요";
            memoInput.required = false;
        }
    } else if (type === 'invest') {
        if (btnInvest) btnInvest.classList.add("selected");
        if (categoryGroup) categoryGroup.style.display = "none";
        if (categorySelect) categorySelect.required = false;
        if (memoLabel) memoLabel.innerText = "투자 종목/자산명";
        if (memoInput) {
            memoInput.placeholder = "예: 삼성전자, S&P500, 비트코인";
            memoInput.required = true;
        }
    }

    renderCategoryDropdowns();
}

// 11. 거래 내역 등록 폼 제출 핸들러
function handleFormSubmit(e) {
    e.preventDefault();

    const dateVal = document.getElementById("date").value;
    const rawAmount = document.getElementById("amount").value.replace(/[^0-9]/g, "");
    const amountVal = Number(rawAmount);
    const categoryVal = document.getElementById("category").value;
    const memoVal = document.getElementById("memo").value.trim();

    if (!amountVal || amountVal <= 0) {
        alert("올바른 금액을 입력해 주세요.");
        return;
    }
    if (state.currentType !== 'invest' && !categoryVal) {
        alert("카테고리를 선택해 주세요.");
        return;
    }
    if (state.currentType === 'invest' && !memoVal) {
        alert("투자 종목/자산명을 입력해 주세요.");
        return;
    }

    if (state.currentType === 'invest') {
        // 투자금으로 등록
        const newInvest = {
            id: `invest-${Date.now()}`,
            date: dateVal,
            name: memoVal, // 카테고리 대신 메모(투자 종목/자산명)를 종목명으로 사용
            amount: amountVal,
            memo: "직접 등록 투자금"
        };
        
        if (!state.investments) state.investments = [];
        state.investments.unshift(newInvest);
        saveLocalStorage();
        
        // 폼 초기화
        document.getElementById("amount").value = "";
        document.getElementById("memo").value = "";
        document.getElementById("amount-korean-helper").innerText = "0 원";
        
        renderAll();
        alert("💰 투자금이 성공적으로 등록되었습니다!");
        
        switchTab('invest-manage');
    } else {
        // 신규 거래 객체 구성
        const newTx = {
            id: `tx-${Date.now()}`,
            type: state.currentType,
            date: dateVal,
            amount: amountVal,
            category: categoryVal,
            memo: memoVal || `${categoryVal} 내역`
        };

        state.transactions.unshift(newTx); // 최신 등록을 가장 위로
        saveLocalStorage();

        // 폼 초기화
        document.getElementById("amount").value = "";
        document.getElementById("memo").value = "";
        document.getElementById("amount-korean-helper").innerText = "0 원";
        
        renderAll();
        alert("📝 내역이 성공적으로 기록되었습니다!");
        switchTab('list');
    }
}

function setQuickDateFilter(preset, event) {
    // 퀵 버튼 스타일 동적 토글
    document.querySelectorAll(".btn-quick-filter").forEach(btn => btn.classList.remove("active"));
    
    const today = new Date();
    let start = new Date();
    let end = new Date();

    // event가 존재하면 active 처리, 없으면 백업 처리
    if (event && event.currentTarget) {
        event.currentTarget.classList.add("active");
    } else {
        // 백업: preset에 대응하는 요소를 찾아 active 처리
        const btnIdMap = {
            'month': 'btn-quick-month'
        };
        const targetId = btnIdMap[preset];
        if (targetId) {
            const btn = document.getElementById(targetId);
            if (btn) btn.classList.add("active");
        } else {
            // ID가 없으면 텍스트 매칭으로 활성화
            const buttons = document.querySelectorAll(".btn-quick-filter");
            const labelMap = { 'today': '오늘', 'week': '이번 주', 'all': '전체' };
            buttons.forEach(btn => {
                if (btn.innerText.trim() === labelMap[preset]) {
                    btn.classList.add("active");
                }
            });
        }
    }

    if (preset === 'today') {
        // 이미 위에서 active를 처리함
    } else if (preset === 'week') {
        start.setDate(today.getDate() - 6);
    } else if (preset === 'month') {
        start = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (preset === 'all') {
        start = new Date(2000, 0, 1);
    }

    document.getElementById("filter-start").value = formatDateString(start);
    document.getElementById("filter-end").value = formatDateString(end);

    applyFilters();
}

function applyFilters() {
    const startDate = document.getElementById("filter-start").value;
    const endDate = document.getElementById("filter-end").value;
    const typeFilter = document.getElementById("filter-type").value;
    const catFilter = document.getElementById("filter-category").value;
    const keyword = document.getElementById("filter-search").value.toLowerCase().trim();

    // 필터 연산 적용
    const filtered = state.transactions.filter(t => {
        // 1) 날짜 조건
        if (startDate && t.date < startDate) return false;
        if (endDate && t.date > endDate) return false;
        
        // 2) 타입 조건
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;

        // 3) 카테고리 조건
        if (catFilter !== 'all' && t.category !== catFilter) return false;

        // 4) 키워드 조건
        if (keyword) {
            const inMemo = t.memo && t.memo.toLowerCase().includes(keyword);
            const inCategory = t.category && t.category.toLowerCase().includes(keyword);
            if (!inMemo && !inCategory) return false;
        }

        return true;
    });

    // 필터링 결과 서머리 계산
    let sumIncome = 0;
    let sumExpense = 0;

    filtered.forEach(t => {
        if (t.type === 'income') sumIncome += t.amount;
        else if (t.type === 'expense') sumExpense += t.amount;
    });

    const sumBalance = sumIncome - sumExpense;

    // 요약바 반영
    document.getElementById("filter-stats-text").innerHTML = `선택 기간 내역: 총 <strong>${filtered.length}</strong>건`;
    document.getElementById("filter-total-income").innerText = formatWon(sumIncome);
    document.getElementById("filter-total-expense").innerText = formatWon(sumExpense);
    document.getElementById("filter-total-balance").innerText = formatWon(sumBalance);
    
    const balancePill = document.getElementById("filter-total-balance");
    if (sumBalance < 0) {
        balancePill.style.color = "var(--expense)";
    } else {
        balancePill.style.color = "var(--primary)";
    }

    renderTransactionTimeline(filtered);
}

// 거래일자별 그룹 렌더링
function renderTransactionTimeline(list) {
    const listContainer = document.getElementById("transaction-list-container");
    const emptyState = document.getElementById("empty-state");

    if (list.length === 0) {
        listContainer.style.display = "none";
        emptyState.style.display = "flex";
        return;
    }

    listContainer.style.display = "flex";
    emptyState.style.display = "none";
    listContainer.innerHTML = "";

    // 날짜별 내역 정렬
    const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date));

    // 날짜 기준으로 그룹 만들기
    const groups = {};
    sorted.forEach(t => {
        if (!groups[t.date]) groups[t.date] = [];
        groups[t.date].push(t);
    });

    // 그룹별 렌더링 시작
    Object.keys(groups).forEach(dateStr => {
        const dateGroup = document.createElement("div");
        dateGroup.className = "date-group";

        // 요일 계산
        const days = ['일', '월', '화', '수', '목', '금', '토'];
        const dateObj = new Date(dateStr);
        const dayLabel = days[dateObj.getDay()];
        const displayDate = `${dateObj.getFullYear()}년 ${String(dateObj.getMonth() + 1).padStart(2, '0')}월 ${String(dateObj.getDate()).padStart(2, '0')}일 (${dayLabel})`;

        const dateHeader = document.createElement("div");
        dateHeader.className = "date-header";
        dateHeader.innerText = displayDate;
        dateGroup.appendChild(dateHeader);

        // 아이템 렌더링
        groups[dateStr].forEach(item => {
            const itemEl = document.createElement("div");
            itemEl.className = "transaction-item";
            itemEl.id = `item-${item.id}`;

            const conf = categoryConfigs[item.category] || categoryConfigs['default'];
            const amountPrefix = item.type === 'income' ? '+' : '-';
            const amountClass = item.type === 'income' ? 'income-type' : 'expense-type';

            itemEl.innerHTML = `
                <div class="item-left">
                    <div class="item-category-badge ${conf.class}">
                        <i class="fa-solid ${conf.icon}"></i>
                    </div>
                    <div class="item-meta">
                        <h4>${item.category}</h4>
                        <span class="memo-text">${escapeHtml(item.memo)}</span>
                    </div>
                </div>
                <div class="item-right">
                    <span class="item-amount ${amountClass}">${amountPrefix}${item.amount.toLocaleString()}원</span>
                    <button class="btn-delete-item" onclick="deleteTransaction('${item.id}')" aria-label="기록 삭제">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `;
            dateGroup.appendChild(itemEl);
        });

        listContainer.appendChild(dateGroup);
    });
}

// 거래 내역 삭제 처리 (화려한 Fade-out 아웃트로 애니메이션 탑재)
function deleteTransaction(id) {
    const itemEl = document.getElementById(`item-${id}`) || document.getElementById(`cal-item-${id}`);
    if (!itemEl) {
        if (confirm("정말로 이 가계부 기록을 삭제하시겠습니까?")) {
            state.transactions = state.transactions.filter(t => t.id !== id);
            saveLocalStorage();
            renderAll();
        }
        return;
    }

    if (confirm("정말로 이 가계부 기록을 삭제하시겠습니까?")) {
        // 애니메이션 클래스 부여
        itemEl.classList.add("deleting");

        // 애니메이션 종료 직후 상태 갱신
        setTimeout(() => {
            state.transactions = state.transactions.filter(t => t.id !== id);
            saveLocalStorage();
            renderAll();
        }, 300);
    }
}

// 13. 차트 렌더링 및 심도 분석 리포트 생성
function renderCharts() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    // 이번 달 데이터 분석
    const thisMonthTx = state.transactions.filter(t => {
        const d = new Date(t.date);
        return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    });

    const expenseStats = {};
    const incomeStats = {};
    let totalExpense = 0;
    let totalIncome = 0;
    let maxSingleExpense = { amount: 0, category: '없음' };

    thisMonthTx.forEach(t => {
        if (t.type === 'expense') {
            expenseStats[t.category] = (expenseStats[t.category] || 0) + t.amount;
            totalExpense += t.amount;
            
            // 단일 지출 최대 금액 탐색
            if (t.amount > maxSingleExpense.amount) {
                maxSingleExpense = { amount: t.amount, category: t.category };
            }
        } else if (t.type === 'income') {
            incomeStats[t.category] = (incomeStats[t.category] || 0) + t.amount;
            totalIncome += t.amount;
        }
    });

    // 이번 달 투자 데이터 집계
    const investStats = {};
    let totalInvestThisMonth = 0;
    const investments = state.investments || [];
    investments.forEach(item => {
        const d = new Date(item.date);
        if (d.getFullYear() === currentYear && d.getMonth() === currentMonth) {
            investStats[item.name] = (investStats[item.name] || 0) + item.amount;
            totalInvestThisMonth += item.amount;
        }
    });

    // 1) 텍스트 리포트 카드 업데이트
    // 최다 지출 카테고리
    const expenseEntries = Object.entries(expenseStats).sort((a, b) => b[1] - a[1]);
    const topCategoryNameEl = document.getElementById("top-category-name");
    const topCategoryAmountEl = document.getElementById("top-category-amount");
    const topCategoryInfoEl = document.getElementById("top-category-info");

    if (expenseEntries.length > 0) {
        topCategoryNameEl.innerText = expenseEntries[0][0];
        topCategoryAmountEl.innerText = formatWon(expenseEntries[0][1]);
        const percent = ((expenseEntries[0][1] / totalExpense) * 100).toFixed(0);
        topCategoryInfoEl.innerText = `이번 달 지출의 약 ${percent}%를 차지합니다.`;
    } else {
        topCategoryNameEl.innerText = "내역 없음";
        topCategoryAmountEl.innerText = "0원";
        topCategoryInfoEl.innerText = "기록된 지출이 아직 존재하지 않습니다.";
    }

    // 최다 수입 카테고리
    const incomeEntries = Object.entries(incomeStats).sort((a, b) => b[1] - a[1]);
    const topIncomeCategoryEl = document.getElementById("top-income-category");
    const topIncomeAmountEl = document.getElementById("top-income-amount");

    if (incomeEntries.length > 0) {
        topIncomeCategoryEl.innerText = incomeEntries[0][0];
        topIncomeAmountEl.innerText = formatWon(incomeEntries[0][1]);
    } else {
        topIncomeCategoryEl.innerText = "내역 없음";
        topIncomeAmountEl.innerText = "0원";
    }

    // 남은 예산 안전도 리포트
    const budgetSafetyEl = document.getElementById("budget-safety-ratio");
    const budgetStatusLabel = document.getElementById("budget-status-label");
    const budgetStatusDesc = document.getElementById("budget-status-desc");

    const usedRatio = state.budget > 0 ? (totalExpense / state.budget) * 100 : 0;
    const safetyRatio = Math.max(100 - usedRatio, 0);
    budgetSafetyEl.innerText = `${safetyRatio.toFixed(0)}%`;

    if (safetyRatio >= 50) {
        budgetStatusLabel.innerText = "매우 안전 🟢";
        budgetStatusLabel.style.color = "var(--income)";
        budgetStatusDesc.innerText = "예산 한도 내에서 현명하고 조화로운 소비 중입니다.";
    } else if (safetyRatio >= 15) {
        budgetStatusLabel.innerText = "소비 경고 🟡";
        budgetStatusLabel.style.color = "var(--accent)";
        budgetStatusDesc.innerText = "예산의 80% 이상을 소진했습니다. 지출 속도를 낮추세요.";
    } else {
        budgetStatusLabel.innerText = "예산 위험 🔴";
        budgetStatusLabel.style.color = "var(--expense)";
        budgetStatusDesc.innerText = "목표 예산 소진이 임박했거나 초과했습니다. 충동 차단!";
    }

    // 2) Chart.js 구현 영역
    const theme = document.documentElement.getAttribute("data-theme");
    const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
    const textColor = theme === 'dark' ? '#9ca3af' : '#4b5563';

    // 지출 도넛 차트
    if (charts.expenseDoughnut) charts.expenseDoughnut.destroy();
    const expLabels = expenseEntries.map(e => e[0]);
    const expData = expenseEntries.map(e => e[1]);
    
    if (expData.length === 0) {
        expLabels.push("지출 없음");
        expData.push(1); // 빈 원형 방지용 더미 데이터
    }

    const expCtx = document.getElementById("expenseDoughnutChart").getContext("2d");
    charts.expenseDoughnut = new Chart(expCtx, {
        type: 'doughnut',
        data: {
            labels: expLabels,
            datasets: [{
                data: expData,
                backgroundColor: [
                    '#f43f5e', '#6366f1', '#f59e0b', '#3b82f6', '#8b5cf6', '#10b981', '#6b7280'
                ],
                borderWidth: theme === 'dark' ? 2 : 1,
                borderColor: theme === 'dark' ? '#1e2740' : '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textColor, font: { family: 'Noto Sans KR', size: 11 } }
                }
            },
            cutout: '65%'
        }
    });

    // 수입 도넛 차트
    if (charts.incomeDoughnut) charts.incomeDoughnut.destroy();
    const incLabels = incomeEntries.map(e => e[0]);
    const incData = incomeEntries.map(e => e[1]);

    if (incData.length === 0) {
        incLabels.push("수입 없음");
        incData.push(1);
    }

    const incCtx = document.getElementById("incomeDoughnutChart").getContext("2d");
    charts.incomeDoughnut = new Chart(incCtx, {
        type: 'doughnut',
        data: {
            labels: incLabels,
            datasets: [{
                data: incData,
                backgroundColor: [
                    '#10b981', '#14b8a6', '#84cc16', '#6366f1', '#6b7280'
                ],
                borderWidth: theme === 'dark' ? 2 : 1,
                borderColor: theme === 'dark' ? '#1e2740' : '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textColor, font: { family: 'Noto Sans KR', size: 11 } }
                }
            },
            cutout: '65%'
        }
    });

    // 투자 도넛 차트 추가
    if (charts.investmentDoughnut) charts.investmentDoughnut.destroy();
    const investEntries = Object.entries(investStats).sort((a, b) => b[1] - a[1]);
    const invLabels = investEntries.map(e => e[0]);
    const invData = investEntries.map(e => e[1]);

    if (invData.length === 0) {
        invLabels.push("투자 없음");
        invData.push(1);
    }

    const invCtx = document.getElementById("investmentDoughnutChart").getContext("2d");
    charts.investmentDoughnut = new Chart(invCtx, {
        type: 'doughnut',
        data: {
            labels: invLabels,
            datasets: [{
                data: invData,
                backgroundColor: [
                    '#8b5cf6', '#a78bfa', '#c084fc', '#6366f1', '#6b7280'
                ],
                borderWidth: theme === 'dark' ? 2 : 1,
                borderColor: theme === 'dark' ? '#1e2740' : '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textColor, font: { family: 'Noto Sans KR', size: 11 } }
                }
            },
            cutout: '65%'
        }
    });

    // 최근 6개월 수입/지출/투자 추이 차트 연산
    const monthData = calculateLast6Months();
    if (charts.monthlyBar) charts.monthlyBar.destroy();

    const monthlyCtx = document.getElementById("monthlyBarChart").getContext("2d");
    charts.monthlyBar = new Chart(monthlyCtx, {
        type: 'bar',
        data: {
            labels: monthData.labels,
            datasets: [
                {
                    label: '수입',
                    data: monthData.incomes,
                    backgroundColor: 'rgba(16, 185, 129, 0.85)',
                    borderRadius: 4
                },
                {
                    label: '지출',
                    data: monthData.expenses,
                    backgroundColor: 'rgba(244, 63, 94, 0.85)',
                    borderRadius: 4
                },
                {
                    label: '투자',
                    data: monthData.investments,
                    backgroundColor: 'rgba(139, 92, 246, 0.85)',
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: textColor, font: { family: 'Outfit', size: 11 } }
                },
                y: {
                    grid: { color: gridColor },
                    ticks: { 
                        color: textColor, 
                        font: { family: 'Outfit', size: 10 },
                        callback: function(value) {
                            if (value >= 10000) return (value / 10000) + '만';
                            return value;
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    position: 'top',
                    labels: { color: textColor, font: { family: 'Noto Sans KR', size: 11 } }
                }
            }
        }
    });
}

// 지난 6개월 수입/지출 흐름 통계 계산 헬퍼
function calculateLast6Months() {
    const labels = [];
    const incomes = [];
    const expenses = [];
    const investments = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
        const targetDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const y = targetDate.getFullYear();
        const m = targetDate.getMonth();
        
        labels.push(`${m + 1}월`);

        let mIncome = 0;
        let mExpense = 0;
        let mInvest = 0;

        state.transactions.forEach(t => {
            const txDate = new Date(t.date);
            if (txDate.getFullYear() === y && txDate.getMonth() === m) {
                if (t.type === 'income') mIncome += t.amount;
                else if (t.type === 'expense') mExpense += t.amount;
            }
        });

        // 월별 투자금 데이터도 함께 추출
        const storedInvestments = state.investments || [];
        storedInvestments.forEach(item => {
            const invDate = new Date(item.date);
            if (invDate.getFullYear() === y && invDate.getMonth() === m) {
                mInvest += item.amount;
            }
        });

        incomes.push(mIncome);
        expenses.push(mExpense);
        investments.push(mInvest);
    }

    return { labels, incomes, expenses, investments };
}

// 14. 모달 관리자 모듈
// 예산 제어
function openBudgetModal() {
    const modal = document.getElementById("budget-modal");
    document.getElementById("budget-input").value = state.budget.toLocaleString();
    document.getElementById("budget-korean-helper").innerText = convertToKoreanWord(state.budget) + " 원";
    modal.classList.add("active");
}

function closeBudgetModal() {
    document.getElementById("budget-modal").classList.remove("active");
}

function saveBudgetAmount() {
    const rawVal = document.getElementById("budget-input").value.replace(/[^0-9]/g, "");
    const parsed = Number(rawVal);
    
    if (parsed <= 0) {
        alert("예산액은 0원보다 커야 합니다.");
        return;
    }

    state.budget = parsed;
    saveLocalStorage();
    closeBudgetModal();
    renderAll();
    
    alert(`💡 이번 달 한 달 목표 예산이 ${formatWon(parsed)}으로 변경되었습니다.`);
}

// 카테고리 제어
function openCategoryModal() {
    state.categoryManageType = state.currentType;
    updateCategoryManageUI();
    document.getElementById("category-modal").classList.add("active");
}

function closeCategoryModal() {
    document.getElementById("category-modal").classList.remove("active");
    renderCategoryDropdowns(); // 드롭다운 리스트 최신 갱신
}

function switchCategoryManageType(type) {
    state.categoryManageType = type;
    
    const btnExp = document.getElementById("btn-cat-expense");
    const btnInc = document.getElementById("btn-cat-income");
    const btnInv = document.getElementById("btn-cat-invest");

    btnExp.classList.remove("active");
    btnInc.classList.remove("active");
    if (btnInv) btnInv.classList.remove("active");

    if (type === 'expense') {
        btnExp.classList.add("active");
    } else if (type === 'income') {
        btnInc.classList.add("active");
    } else if (type === 'invest') {
        if (btnInv) btnInv.classList.add("active");
    }

    updateCategoryManageUI();
}

function updateCategoryManageUI() {
    const listContainer = document.getElementById("category-items-list");
    listContainer.innerHTML = "";
    
    const catList = state.categories[state.categoryManageType];
    
    catList.forEach(cat => {
        const item = document.createElement("div");
        item.className = "category-manage-item";
        
        const conf = categoryConfigs[cat] || categoryConfigs['default'];

        item.innerHTML = `
            <span><i class="fa-solid ${conf.icon} text-gold"></i> ${cat}</span>
            <button class="btn-delete-cat" onclick="deleteCategory('${cat}')" aria-label="삭제">
                <i class="fa-solid fa-xmark"></i>
            </button>
        `;
        listContainer.appendChild(item);
    });
}

function addNewCategory() {
    const input = document.getElementById("new-category-input");
    const value = input.value.trim();

    if (!value) return;

    const currentList = state.categories[state.categoryManageType];
    
    if (currentList.includes(value)) {
        alert("이미 존재하는 카테고리 이름입니다.");
        return;
    }

    currentList.push(value);
    saveLocalStorage();
    
    input.value = "";
    updateCategoryManageUI();
}

function deleteCategory(catName) {
    const currentList = state.categories[state.categoryManageType];
    
    // 카테고리 최소 안전 장치
    if (currentList.length <= 1) {
        alert("최소 하나 이상의 카테고리는 유지되어야 합니다.");
        return;
    }

    if (confirm(`'${catName}' 카테고리를 삭제하시겠습니까? 기존 가계부의 해당 기록 카테고리는 변경되지 않고 유지됩니다.`)) {
        state.categories[state.categoryManageType] = currentList.filter(c => c !== catName);
        saveLocalStorage();
        updateCategoryManageUI();
    }
}

// 15. 유틸리티 백업 및 복구 (엑셀 한글 안 깨지는 UTF-8 BOM 대응 CSV 익스포트)
function exportCSV() {
    if (state.transactions.length === 0) {
        alert("내보낼 가계부 기록이 없습니다.");
        return;
    }

    let csvContent = "\uFEFF"; // UTF-8 BOM 삽입 (엑셀 인코딩 유도)
    csvContent += "ID,날짜,유형,카테고리,금액(원),메모\n";

    state.transactions.forEach(t => {
        const row = [
            t.id,
            t.date,
            t.type === 'income' ? '수입' : '지출',
            t.category,
            t.amount,
            `"${t.memo.replace(/"/g, '""')}"` // 메모 쉼표 오파싱 방지
        ].join(",");
        csvContent += row + "\n";
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    const today = formatDateString(new Date());
    link.setAttribute("href", url);
    link.setAttribute("download", `가계부_백업_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function triggerCSVImport() {
    document.getElementById("csv-import-input").click();
}

function importCSV(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            const text = evt.target.result;
            const lines = text.split(/\r?\n/);
            const importedTransactions = [];

            // 헤더 건너뛰고 1번째 줄부터 파싱
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;

                // 쉼표 분할 처리 (따옴표 문자열 대응)
                const parts = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(",");
                if (parts.length < 5) continue;

                const id = parts[0].replace(/"/g, "") || `imported-${Date.now()}-${i}`;
                const date = parts[1].replace(/"/g, "");
                const typeText = parts[2].replace(/"/g, "");
                const category = parts[3].replace(/"/g, "");
                const amount = Number(parts[4].replace(/"/g, ""));
                const memo = parts[5] ? parts[5].replace(/^"|"$/g, "").replace(/""/g, '"') : "";

                const type = (typeText === '수입' || typeText === 'income') ? 'income' : 'expense';

                if (date && category && !isNaN(amount)) {
                    importedTransactions.push({ id, date, type, category, amount, memo });
                }
            }

            if (importedTransactions.length === 0) {
                alert("가져올 수 있는 가계부 레코드가 유효하지 않습니다.");
                return;
            }

            if (confirm(`${importedTransactions.length}건의 데이터를 기존 가계부에 통합하시겠습니까? (동일 ID 존재 시 덮어쓰기)`)) {
                // 병합 연산
                importedTransactions.forEach(imported => {
                    // 중복 아이디 제거 후 병합
                    state.transactions = state.transactions.filter(t => t.id !== imported.id);
                    state.transactions.push(imported);
                });
                
                // 정렬 동기화
                state.transactions.sort((a, b) => b.date.localeCompare(a.date));
                
                saveLocalStorage();
                renderAll();
                
                alert("📦 CSV 데이터 백업 병합이 무사히 완료되었습니다!");
            }
        } catch (err) {
            alert("CSV 파일 파싱에 실패했습니다. 형식 규격을 확인해 주세요.");
            console.error(err);
        }
    };
    reader.readAsText(file);
    e.target.value = ""; // 초기화
}

// 16. 전체 데이터 초기화 및 보조 제어
function confirmResetAll() {
    if (confirm("🚨 가계부의 전체 내역, 맞춤 카테고리, 예산 금액, 대출 정보를 모두 공장 초기화하시겠습니까?\n이 작업은 되돌릴 수 없습니다.")) {
        localStorage.removeItem("smart_ledger_state");
        state = {
            transactions: [],
            budget: 1000000,
            categories: {
                expense: ['식비', '교통', '쇼핑', '문화생활', '주거/통신', '기타', '대출상환'],
                income: ['월급', '부수입', '용돈', '기타']
            },
            currentType: 'expense',
            categoryManageType: 'expense',
            loans: [],
            repayments: [],
            investments: []
        };
        
        // 새로 생성할 때 목 데이터를 다시 넣지 않기 위해 수동 저장
        saveLocalStorage();
        renderAll();
        alert("🧼 초기화 완료! 처음 상태의 새 깨끗한 가계부가 되었습니다.");
        switchTab('register');
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const targetTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute("data-theme", targetTheme);
    
    // 차트 컬러가 라이트/다크에 영향을 받으므로 차트 재생성
    if (document.getElementById("chart").classList.contains("active")) {
        renderCharts();
    }
}

// 17. 텍스트 명언 처리 및 헬퍼 함수군
function setRandomQuote() {
    const idx = Math.floor(Math.random() * financialQuotes.length);
    document.getElementById("financial-quote").innerText = `"${financialQuotes[idx]}"`;
}

function formatWon(num) {
    return `${num.toLocaleString()}원`;
}

function formatDateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function escapeHtml(unsafe) {
    if (!unsafe) return "";
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

/* ==========================================================================
   18. 대출 및 상환 관리 비즈니스 로직 추가
   ========================================================================== */

// 대출 및 상환 Mock 데이터 생성 모듈
function generateMockLoanData() {
    // 1) 신용대출
    const kakaoLoan = {
        id: "loan-kakao-credit",
        name: "직장인 신용대출",
        lender: "카카오뱅크",
        type: "credit",
        principal: 30000000,
        interestRate: 4.85,
        startDate: "2026-01-10",
        termMonths: 24,
        repaymentType: "level-principal-interest",
        currentBalance: 30000000,
        memo: "직장인 생활 안정을 위한 마이너스통장 대용 신용대출"
    };
    
    // 2) 담보대출
    const kookminLoan = {
        id: "loan-kb-mortgage",
        name: "청년 버팀목 전세자금대출",
        lender: "국민은행",
        type: "mortgage",
        principal: 80000000,
        interestRate: 2.10,
        startDate: "2025-06-15",
        termMonths: 24,
        repaymentType: "bullet",
        currentBalance: 80000000,
        memo: "전세 계약 만기 전세자금 대출"
    };
    
    state.loans = [kakaoLoan, kookminLoan];
    
    // 상환 더미 데이터 추가 (카카오 대출 상환 내역)
    const repayment1 = {
        id: "repay-mock-1",
        loanId: "loan-kakao-credit",
        date: "2026-02-10",
        principalPaid: 1200000,
        interestPaid: 121250,
        totalAmount: 1321250,
        type: "regular",
        memo: "1회차 정기 상환",
        autoLogToLedger: true,
        ledgerTxId: "tx-repay-mock-1"
    };
    
    const repayment2 = {
        id: "repay-mock-2",
        loanId: "loan-kakao-credit",
        date: "2026-03-10",
        principalPaid: 1200000,
        interestPaid: 116400,
        totalAmount: 1316400,
        type: "regular",
        memo: "2회차 정기 상환",
        autoLogToLedger: true,
        ledgerTxId: "tx-repay-mock-2"
    };
    
    const repayment3 = {
        id: "repay-mock-3",
        loanId: "loan-kakao-credit",
        date: "2026-04-10",
        principalPaid: 1200000,
        interestPaid: 111550,
        totalAmount: 1311550,
        type: "regular",
        memo: "3회차 정기 상환",
        autoLogToLedger: true,
        ledgerTxId: "tx-repay-mock-3"
    };
    
    const repayment4 = {
        id: "repay-mock-4",
        loanId: "loan-kakao-credit",
        date: "2026-05-10",
        principalPaid: 1200000,
        interestPaid: 106700,
        totalAmount: 1306700,
        type: "regular",
        memo: "4회차 정기 상환",
        autoLogToLedger: true,
        ledgerTxId: "tx-repay-mock-4"
    };
    
    state.repayments = [repayment1, repayment2, repayment3, repayment4];
    
    // 대출 잔액 동기화
    kakaoLoan.currentBalance = 30000000 - (1200000 * 4);
    
    // 가계부 지출 피드에 상환 내역 mock 데이터 추가
    state.repayments.forEach(r => {
        state.transactions.unshift({
            id: r.ledgerTxId,
            type: "expense",
            date: r.date,
            amount: r.totalAmount,
            category: "대출상환",
            memo: `[카카오뱅크] ${r.memo} (원금:${r.principalPaid.toLocaleString()}원, 이자:${r.interestPaid.toLocaleString()}원)`
        });
    });
}

// 대출 등록 모달 제어
function openAddLoanModal() {
    document.getElementById("loan-form").reset();
    const todayStr = formatDateString(new Date());
    document.getElementById("loan-start-date").value = todayStr;
    document.getElementById("loan-principal").value = "";
    document.getElementById("loan-principal-korean-helper").innerText = "0 원";
    document.getElementById("loan-modal").classList.add("active");
}

function closeAddLoanModal() {
    document.getElementById("loan-modal").classList.remove("active");
}

// 대출 등록 핸들러
function handleAddLoan(e) {
    e.preventDefault();

    const name = document.getElementById("loan-name").value.trim();
    const lender = document.getElementById("loan-lender").value.trim();
    const type = document.getElementById("loan-type").value;
    const rawPrincipal = document.getElementById("loan-principal").value.replace(/[^0-9]/g, "");
    const principal = Number(rawPrincipal);
    const interestRate = parseFloat(document.getElementById("loan-interest-rate").value);
    const startDate = document.getElementById("loan-start-date").value;
    const term = parseInt(document.getElementById("loan-term").value);
    const repaymentType = document.getElementById("loan-repayment-type").value;
    const memo = document.getElementById("loan-memo").value.trim();

    if (!principal || principal <= 0) {
        alert("올바른 대출 계약 원금을 입력해 주세요.");
        return;
    }
    if (isNaN(interestRate) || interestRate < 0) {
        alert("올바른 이자율을 입력해 주세요.");
        return;
    }
    if (!term || term <= 0) {
        alert("올바른 대출 기간을 입력해 주세요.");
        return;
    }

    const newLoan = {
        id: `loan-${Date.now()}`,
        name,
        lender,
        type,
        principal,
        interestRate,
        startDate,
        termMonths: term,
        repaymentType,
        currentBalance: principal,
        memo: memo || `${lender} ${name}`
    };

    if (!state.loans) state.loans = [];
    state.loans.push(newLoan);
    saveLocalStorage();
    closeAddLoanModal();
    renderAll();

    alert(`🏦 새 대출 계좌 [${name}] 등록이 완료되었습니다!`);
}

// 대출 삭제 핸들러
function deleteLoan(loanId) {
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) return;

    if (confirm(`🚨 정말로 대출 계좌 '${loan.name}'을(를) 삭제하시겠습니까?\n이 대출과 관련된 모든 상환 내역 및 가계부에 자동 연동 기입된 지출 내역도 함께 삭제되며 복구할 수 없습니다.`)) {
        // 연동된 상환 내역 필터링 및 관련 지출 거래 제거
        const relatedRepayments = state.repayments.filter(r => r.loanId === loanId);
        relatedRepayments.forEach(repay => {
            if (repay.autoLogToLedger && repay.ledgerTxId) {
                state.transactions = state.transactions.filter(t => t.id !== repay.ledgerTxId);
            }
        });

        // 대출 및 상환 데이터 삭제
        state.loans = state.loans.filter(l => l.id !== loanId);
        state.repayments = state.repayments.filter(r => r.loanId !== loanId);

        saveLocalStorage();
        renderAll();
        alert("🗑️ 대출 계좌 및 연동된 모든 거래 데이터가 완전히 삭제되었습니다.");
    }
}

// 상환 모달 제어
function openRepayModal(loanId) {
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) return;

    document.getElementById("repay-loan-id").value = loan.id;
    document.getElementById("repay-loan-name-display").value = `[${loan.lender}] ${loan.name} (잔액: ${loan.currentBalance.toLocaleString()}원)`;
    document.getElementById("repay-date").value = formatDateString(new Date());
    document.getElementById("repay-principal").value = "";
    document.getElementById("repay-interest").value = "";
    document.getElementById("repay-principal-korean-helper").innerText = "0 원";
    document.getElementById("repay-interest-korean-helper").innerText = "0 원";
    document.getElementById("repay-memo").value = "";
    document.getElementById("repay-auto-log").checked = true;

    // 만기일시상환(bullet)일 경우 정기 상환 시 원금은 기본적으로 0원이거나 이자만 납입하므로 자동 계산 지원을 위한 힌트
    if (loan.repaymentType === 'bullet') {
        document.getElementById("repay-type").value = "regular";
        document.getElementById("repay-principal").value = "0";
        document.getElementById("repay-principal-korean-helper").innerText = "0 원";
        
        // 간이 이자 계산 힌트 (한 달분 대략 계산: 원금 * 이율 / 12)
        const approxMonthlyInterest = Math.round((loan.currentBalance * (loan.interestRate / 100)) / 12);
        document.getElementById("repay-interest").value = approxMonthlyInterest.toLocaleString();
        document.getElementById("repay-interest-korean-helper").innerText = convertToKoreanWord(approxMonthlyInterest) + " 원";
    } else {
        // 원리금균등 또는 원금균등은 기본 포맷
        document.getElementById("repay-type").value = "regular";
        
        // 대략적인 평균 매월 납입액 유추 힌트 기입 (원금 / 총 개월수)
        const approxPrincipal = Math.round(loan.principal / loan.termMonths);
        document.getElementById("repay-principal").value = approxPrincipal.toLocaleString();
        document.getElementById("repay-principal-korean-helper").innerText = convertToKoreanWord(approxPrincipal) + " 원";
        
        const approxInterest = Math.round((loan.currentBalance * (loan.interestRate / 100)) / 12);
        document.getElementById("repay-interest").value = approxInterest.toLocaleString();
        document.getElementById("repay-interest-korean-helper").innerText = convertToKoreanWord(approxInterest) + " 원";
    }

    document.getElementById("repay-modal").classList.add("active");
}

function closeRepayModal() {
    document.getElementById("repay-modal").classList.remove("active");
}

// 상환 기록 등록 핸들러
function handleRecordRepayment(e) {
    e.preventDefault();

    const loanId = document.getElementById("repay-loan-id").value;
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) return;

    const date = document.getElementById("repay-date").value;
    const rawPrincipal = document.getElementById("repay-principal").value.replace(/[^0-9]/g, "");
    const principalPaid = Number(rawPrincipal);
    const rawInterest = document.getElementById("repay-interest").value.replace(/[^0-9]/g, "");
    const interestPaid = Number(rawInterest);
    const type = document.getElementById("repay-type").value;
    const memo = document.getElementById("repay-memo").value.trim();
    const autoLog = document.getElementById("repay-auto-log").checked;

    const totalAmount = principalPaid + interestPaid;

    if (totalAmount <= 0) {
        alert("상환 원금 또는 이자 금액이 있어야 합니다.");
        return;
    }
    if (principalPaid > loan.currentBalance) {
        alert(`상환할 원금이 현재 대출 잔액보다 큽니다.\n(현재 잔액: ${loan.currentBalance.toLocaleString()}원)`);
        return;
    }

    const repayId = `repay-${Date.now()}`;
    const ledgerTxId = autoLog ? `tx-${repayId}` : null;

    const newRepay = {
        id: repayId,
        loanId,
        date,
        principalPaid,
        interestPaid,
        totalAmount,
        type,
        memo: memo || `${loan.name} ${type === 'regular' ? '정기' : '중도'}상환`,
        autoLogToLedger: autoLog,
        ledgerTxId
    };

    // 대출 잔액 업데이트
    loan.currentBalance -= principalPaid;
    
    if (!state.repayments) state.repayments = [];
    state.repayments.unshift(newRepay);

    // 가계부 지출 피드 연동
    if (autoLog) {
        const ledgerMemo = `[${loan.lender}] ${newRepay.memo} (원금:${principalPaid.toLocaleString()}원, 이자:${interestPaid.toLocaleString()}원)`;
        state.transactions.unshift({
            id: ledgerTxId,
            type: "expense",
            date: date,
            amount: totalAmount,
            category: "대출상환",
            memo: ledgerMemo
        });
    }

    saveLocalStorage();
    closeRepayModal();
    renderAll();

    alert(`💸 대출 상환 및 납입 기록(${formatWon(totalAmount)})이 완료되었습니다!`);
}

// 상환 기록 삭제(취소) 핸들러
function deleteRepayment(repayId) {
    const repay = state.repayments.find(r => r.id === repayId);
    if (!repay) return;

    const loan = state.loans.find(l => l.id === repay.loanId);
    const loanName = loan ? loan.name : "삭제된 대출";

    if (confirm(`💸 이 상환 기록을 취소(삭제)하시겠습니까?\n대출 잔액이 ${repay.principalPaid.toLocaleString()}원 만큼 복구되며, 가계부에 연동 등록된 지출 내역도 자동 삭제됩니다.`)) {
        
        // 1) 대출 잔액 원복
        if (loan) {
            loan.currentBalance = Math.min(loan.principal, loan.currentBalance + repay.principalPaid);
        }

        // 2) 연동 지출 내역 삭제
        if (repay.autoLogToLedger && repay.ledgerTxId) {
            state.transactions = state.transactions.filter(t => t.id !== repay.ledgerTxId);
        }

        // 3) 상환 배열에서 제거
        state.repayments = state.repayments.filter(r => r.id !== repayId);

        saveLocalStorage();
        renderAll();
        alert("🔄 상환 기록 취소 및 가계부 지출 데이터 원복이 완료되었습니다.");
    }
}

// 대출 탭 메인 렌더링 함수
function renderLoanTab() {
    const loanTotalBalanceEl = document.getElementById("loan-total-balance");
    const loanTotalPrincipalEl = document.getElementById("loan-total-principal");
    const loanMonthlyRepayEl = document.getElementById("loan-monthly-repay");
    const loanListContainer = document.getElementById("loan-list-container");
    const loanEmptyState = document.getElementById("loan-empty-state");
    const repaymentListContainer = document.getElementById("repayment-list-container");
    const repayEmptyState = document.getElementById("repay-empty-state");

    if (!loanTotalBalanceEl) return; // 렌더링할 탭 요소가 초기 로딩이 덜 끝났을 시 리턴

    // 1) 대출 현황 요약 카드 채우기
    const loans = state.loans || [];
    const repayments = state.repayments || [];
    
    let totalBalance = 0;
    let totalPrincipal = 0;
    
    loans.forEach(l => {
        totalBalance += l.currentBalance;
        totalPrincipal += l.principal;
    });

    // 이번 달 상환액 집계
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    let monthlyRepayAmount = 0;
    repayments.forEach(r => {
        const rDate = new Date(r.date);
        if (rDate.getFullYear() === currentYear && rDate.getMonth() === currentMonth) {
            monthlyRepayAmount += r.totalAmount;
        }
    });

    loanTotalBalanceEl.innerText = formatWon(totalBalance);
    loanTotalPrincipalEl.innerText = formatWon(totalPrincipal);
    loanMonthlyRepayEl.innerText = formatWon(monthlyRepayAmount);

    // 2) 대출 목록 계좌 카드 렌더링
    if (loans.length === 0) {
        loanListContainer.style.display = "none";
        loanEmptyState.style.display = "flex";
    } else {
        loanListContainer.style.display = "flex";
        loanEmptyState.style.display = "none";
        loanListContainer.innerHTML = "";

        loans.forEach(loan => {
            const card = document.createElement("div");
            
            // 대출 타입 세부화
            let typeName = "신용 대출";
            let typeClass = "credit";
            let typeIcon = "fa-money-bill-wave";
            
            if (loan.type === "mortgage") {
                typeName = "주택담보 대출";
                typeClass = "mortgage";
                typeIcon = "fa-house-chimney-window";
            } else if (loan.type === "deposit") {
                typeName = "예적금 담보";
                typeClass = "deposit";
                typeIcon = "fa-piggy-bank";
            } else if (loan.type === "other") {
                typeName = "기타 대출";
                typeClass = "other";
                typeIcon = "fa-circle-question";
            }

            card.className = `loan-card loan-card-${typeClass}`;
            
            // 상환 진척도 계산
            const repaidAmount = loan.principal - loan.currentBalance;
            const progressRatio = loan.principal > 0 ? (repaidAmount / loan.principal) * 100 : 0;

            // 상환 방식 한글화
            let repayMethodName = "원리금 균등";
            if (loan.repaymentType === "level-principal") repayMethodName = "원금 균등";
            if (loan.repaymentType === "bullet") repayMethodName = "만기 일시";

            // 잔여 개월 계산 (간이 연산: 시작일로부터 현재까지 경과 월수를 빼줌)
            const start = new Date(loan.startDate);
            const today = new Date();
            const diffMonths = (today.getFullYear() - start.getFullYear()) * 12 + today.getMonth() - start.getMonth();
            const remainingMonths = Math.max(0, loan.termMonths - Math.max(0, diffMonths));

            card.innerHTML = `
                <div class="loan-card-header">
                    <div class="loan-badge-info">
                        <span class="loan-type-badge ${typeClass}"><i class="fa-solid ${typeIcon}"></i> ${typeName}</span>
                        <div>
                            <h4 class="loan-card-title">${escapeHtml(loan.name)}</h4>
                            <div class="loan-card-lender">${escapeHtml(loan.lender)}</div>
                        </div>
                    </div>
                    <button class="loan-card-delete-btn" onclick="deleteLoan('${loan.id}')" aria-label="대출 삭제">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
                <div class="loan-balance-section">
                    <div class="loan-balance-label">남은 대출 잔액</div>
                    <div class="loan-balance-amount">${loan.currentBalance.toLocaleString()}원</div>
                    <div class="loan-principal-amount">최초 계약 대출금: ${loan.principal.toLocaleString()}원</div>
                </div>
                <div class="loan-progress-container">
                    <div class="loan-progress-label">
                        <span>상환 진척률</span>
                        <span class="loan-progress-percent">${progressRatio.toFixed(1)}%</span>
                    </div>
                    <div class="loan-progress-track">
                        <div class="loan-progress-bar" style="width: ${progressRatio}%"></div>
                    </div>
                </div>
                <div class="loan-meta-grid">
                    <div class="loan-meta-item">
                        <span class="loan-meta-label">연 금리</span>
                        <span class="loan-meta-val" style="color: var(--expense);">${loan.interestRate.toFixed(2)}%</span>
                    </div>
                    <div class="loan-meta-item">
                        <span class="loan-meta-label">상환 방식</span>
                        <span class="loan-meta-val">${repayMethodName}</span>
                    </div>
                    <div class="loan-meta-item">
                        <span class="loan-meta-label">대출 시작일</span>
                        <span class="loan-meta-val">${loan.startDate}</span>
                    </div>
                    <div class="loan-meta-item">
                        <span class="loan-meta-label">남은 대출 기간</span>
                        <span class="loan-meta-val">${remainingMonths}개월 / ${loan.termMonths}개월</span>
                    </div>
                </div>
                <div class="loan-card-actions">
                    <button class="btn-loan-repay" onclick="openRepayModal('${loan.id}')">
                        <i class="fa-solid fa-receipt"></i> 상환 기록하기
                    </button>
                </div>
            `;
            
            loanListContainer.appendChild(card);
        });
    }

    // 3) 상환 내역 타임라인 렌더링
    if (repayments.length === 0) {
        repaymentListContainer.style.display = "none";
        repayEmptyState.style.display = "flex";
    } else {
        repaymentListContainer.style.display = "flex";
        repayEmptyState.style.display = "none";
        repaymentListContainer.innerHTML = "";

        // 날짜별 상환 그룹화 정렬
        const sortedRepays = [...repayments].sort((a, b) => b.date.localeCompare(a.date));
        
        const repaysByDate = {};
        sortedRepays.forEach(r => {
            if (!repaysByDate[r.date]) repaysByDate[r.date] = [];
            repaysByDate[r.date].push(r);
        });

        Object.keys(repaysByDate).forEach(dateStr => {
            const dateGroup = document.createElement("div");
            dateGroup.className = "date-group";

            const days = ['일', '월', '화', '수', '목', '금', '토'];
            const dateObj = new Date(dateStr);
            const dayLabel = days[dateObj.getDay()];
            const displayDate = `${dateObj.getFullYear()}년 ${String(dateObj.getMonth() + 1).padStart(2, '0')}월 ${String(dateObj.getDate()).padStart(2, '0')}일 (${dayLabel})`;

            const dateHeader = document.createElement("div");
            dateHeader.className = "date-header";
            dateHeader.innerText = displayDate;
            dateGroup.appendChild(dateHeader);

            repaysByDate[dateStr].forEach(item => {
                const itemEl = document.createElement("div");
                itemEl.className = "transaction-item";
                
                const targetLoan = loans.find(l => l.id === item.loanId);
                const loanNameStr = targetLoan ? targetLoan.name : "삭제된 대출 상품";
                const lenderStr = targetLoan ? `[${targetLoan.lender}] ` : "";

                const badgeClass = item.type === "extra" ? "repay-badge-extra" : "repay-badge-regular";
                const badgeText = item.type === "extra" ? "중도" : "정기";
                const badgeIcon = item.type === "extra" ? "fa-bolt-lightning" : "fa-calendar-check";

                itemEl.innerHTML = `
                    <div class="item-left">
                        <div class="item-category-badge ${badgeClass}" style="color: inherit;">
                            <i class="fa-solid ${badgeIcon}"></i>
                        </div>
                        <div class="item-meta">
                            <span class="loan-type-badge ${badgeClass}" style="display: inline-block; padding: 2px 6px; font-size: 0.65rem; font-weight: 700; margin-bottom: 2px;">${badgeText} 상환</span>
                            <h4>${lenderStr}${escapeHtml(loanNameStr)}</h4>
                            <span class="memo-text">${escapeHtml(item.memo)}</span>
                        </div>
                    </div>
                    <div class="item-right">
                        <div style="text-align: right;">
                            <span class="item-amount expense-type" style="display: block;">-${item.totalAmount.toLocaleString()}원</span>
                            <span class="repay-amount-detail">(원금: ${item.principalPaid.toLocaleString()}원, 이자: ${item.interestPaid.toLocaleString()}원)</span>
                        </div>
                        <button class="btn-delete-item" onclick="deleteRepayment('${item.id}')" aria-label="기록 취소">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                `;
                dateGroup.appendChild(itemEl);
            });

            repaymentListContainer.appendChild(dateGroup);
        });
    }
}

/* ==========================================================================
   19. 투자 및 포트폴리오 관리 비즈니스 로직 추가
   ========================================================================== */

function generateMockInvestmentData() {
    const today = new Date();
    
    const mockInvestments = [
        {
            id: "invest-mock-1",
            name: "삼성전자 주식",
            amount: 3000000,
            date: formatDateString(new Date(today.getFullYear(), today.getMonth() - 2, 15)),
            memo: "장기 우량주 분할 매수"
        },
        {
            id: "invest-mock-2",
            name: "미국 S&P 500 ETF",
            amount: 5000000,
            date: formatDateString(new Date(today.getFullYear(), today.getMonth() - 1, 10)),
            memo: "지수 추종 연금 저축 자산"
        },
        {
            id: "invest-mock-3",
            name: "비트코인",
            amount: 1500000,
            date: formatDateString(new Date(today.getFullYear(), today.getMonth(), 20)),
            memo: "적립식 비트코인 소액 구매"
        }
    ];
    
    state.investments = mockInvestments;
}

// 투자 관리 탭 렌더링 함수
function renderInvestTab() {
    const totalBalanceEl = document.getElementById("invest-total-balance");
    const monthlyTotalEl = document.getElementById("invest-monthly-total");
    const holdingsCountEl = document.getElementById("invest-holdings-count");
    const listContainer = document.getElementById("tab-invest-history-list");
    const emptyState = document.getElementById("tab-invest-empty-state");

    if (!totalBalanceEl) return;

    const investments = state.investments || [];
    
    // 1) 총 투자 자산
    const totalBalance = investments.reduce((sum, item) => sum + item.amount, 0);
    totalBalanceEl.innerText = formatWon(totalBalance);

    // 2) 이번 달 투자액
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    const monthlyTotal = investments
        .filter(item => {
            const d = new Date(item.date);
            return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
        })
        .reduce((sum, item) => sum + item.amount, 0);
    monthlyTotalEl.innerText = formatWon(monthlyTotal);

    // 3) 투자 보유 종목 수 (고유한 종목명 개수)
    const uniqueHoldings = new Set(investments.map(item => item.name));
    holdingsCountEl.innerText = `${uniqueHoldings.size}개`;

    // 4) 투자금 납입 역사 흐름 렌더링
    if (investments.length === 0) {
        listContainer.style.display = "none";
        emptyState.style.display = "flex";
    } else {
        listContainer.style.display = "flex";
        emptyState.style.display = "none";
        listContainer.innerHTML = "";

        // 날짜별 정렬 후 날짜 기준 그룹화
        const sorted = [...investments].sort((a, b) => b.date.localeCompare(a.date));
        const groups = {};
        sorted.forEach(item => {
            if (!groups[item.date]) groups[item.date] = [];
            groups[item.date].push(item);
        });

        // 날짜 그룹별 렌더링
        Object.keys(groups).forEach(dateStr => {
            const dateGroup = document.createElement("div");
            dateGroup.className = "date-group";

            const days = ['일', '월', '화', '수', '목', '금', '토'];
            const dateObj = new Date(dateStr);
            const dayLabel = days[dateObj.getDay()];
            const displayDate = `${dateObj.getFullYear()}년 ${String(dateObj.getMonth() + 1).padStart(2, '0')}월 ${String(dateObj.getDate()).padStart(2, '0')}일 (${dayLabel})`;

            const dateHeader = document.createElement("div");
            dateHeader.className = "date-header";
            dateHeader.innerText = displayDate;
            dateGroup.appendChild(dateHeader);

            groups[dateStr].forEach(item => {
                const itemEl = document.createElement("div");
                itemEl.className = "transaction-item";
                itemEl.id = `invest-item-${item.id}`;

                itemEl.innerHTML = `
                    <div class="item-left">
                        <div class="item-category-badge cat-culture" style="background-color: #8b5cf6;">
                            <i class="fa-solid fa-chart-line"></i>
                        </div>
                        <div class="item-meta">
                            <h4>${escapeHtml(item.name)}</h4>
                            <span class="memo-text">${escapeHtml(item.memo || "투자 자산")}</span>
                        </div>
                    </div>
                    <div class="item-right">
                        <span class="item-amount" style="color: #a78bfa;">${item.amount.toLocaleString()}원</span>
                        <button class="btn-delete-item" onclick="deleteInvestment('${item.id}')" aria-label="기록 삭제">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                `;
                dateGroup.appendChild(itemEl);
            });

            listContainer.appendChild(dateGroup);
        });
    }
}

// 투자 관리 탭에서 투자 자산 직접 등록 핸들러
function handleTabAddInvestment(e) {
    e.preventDefault();

    const date = document.getElementById("tab-invest-date").value;
    const name = document.getElementById("tab-invest-name").value.trim();
    const rawAmount = document.getElementById("tab-invest-amount").value.replace(/[^0-9]/g, "");
    const amount = Number(rawAmount);
    const memo = document.getElementById("tab-invest-memo").value.trim();

    if (!amount || amount <= 0) {
        alert("올바른 투자 금액을 입력해 주세요.");
        return;
    }

    const newInvest = {
        id: `invest-${Date.now()}`,
        date,
        name,
        amount,
        memo: memo || `${name} 투자`
    };

    if (!state.investments) state.investments = [];
    state.investments.unshift(newInvest);

    saveLocalStorage();

    // 폼 초기화
    document.getElementById("tab-investment-form").reset();
    document.getElementById("tab-invest-date").value = formatDateString(new Date());
    document.getElementById("tab-invest-amount-korean-helper").innerText = "0 원";

    renderAll();
    alert(`💰 투자 자산 [${name}]에 ${formatWon(amount)}이(가) 성공적으로 등록되었습니다!`);
}

function deleteInvestment(id) {
    const invest = state.investments.find(i => i.id === id);
    if (!invest) return;

    if (confirm(`정말로 '${invest.name}' 투자 기록을 삭제하시겠습니까?`)) {
        state.investments = state.investments.filter(i => i.id !== id);
        saveLocalStorage();
        renderAll();
        alert("🗑️ 투자 기록이 삭제되었습니다.");
    }
}

/* ==========================================================================
   20. 달력 및 일자별 가계부 내역 조회 로직 추가
   ========================================================================== */

function renderCalendar() {
    const monthYearEl = document.getElementById("calendar-month-year");
    const gridDaysEl = document.getElementById("calendar-grid-days");
    if (!monthYearEl || !gridDaysEl) return;
    
    const year = state.calendarYear;
    const month = state.calendarMonth;
    
    monthYearEl.innerText = `${year}년 ${String(month + 1).padStart(2, '0')}월`;
    gridDaysEl.innerHTML = "";
    
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    
    // 1. 이전 달 빈 칸 채우기
    for (let i = 0; i < firstDayIndex; i++) {
        const dayDiv = document.createElement("div");
        dayDiv.className = "calendar-day empty";
        gridDaysEl.appendChild(dayDiv);
    }
    
    const todayStr = formatDateString(new Date());
    
    // 2. 이번 달 일자 채우기
    for (let day = 1; day <= totalDays; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        
        const dayDiv = document.createElement("div");
        dayDiv.className = "calendar-day";
        
        const currentDayIndex = new Date(year, month, day).getDay();
        if (currentDayIndex === 0) dayDiv.classList.add("sun");
        if (currentDayIndex === 6) dayDiv.classList.add("sat");
        if (dateStr === todayStr) dayDiv.classList.add("today");
        if (dateStr === state.selectedDateStr) dayDiv.classList.add("selected");
        
        dayDiv.setAttribute("data-date", dateStr);
        dayDiv.onclick = () => selectCalendarDate(dateStr);
        
        // 일별 지출/수입 계산
        let dayExpense = 0;
        let dayIncome = 0;
        state.transactions.forEach(t => {
            if (t.date === dateStr) {
                if (t.type === 'expense') dayExpense += t.amount;
                else if (t.type === 'income') dayIncome += t.amount;
            }
        });
        
        // 날짜 라벨 추가
        const numSpan = document.createElement("span");
        numSpan.className = "cal-day-num";
        numSpan.innerText = day;
        dayDiv.appendChild(numSpan);
        
        // 금액 라벨 추가
        if (dayExpense > 0 || dayIncome > 0) {
            const amountsDiv = document.createElement("div");
            amountsDiv.className = "cal-day-amounts";
            
            if (dayIncome > 0) {
                const incSpan = document.createElement("span");
                incSpan.className = "cal-day-income";
                incSpan.innerText = `+${formatShorthand(dayIncome)}`;
                amountsDiv.appendChild(incSpan);
            }
            if (dayExpense > 0) {
                const expSpan = document.createElement("span");
                expSpan.className = "cal-day-expense";
                expSpan.innerText = `-${formatShorthand(dayExpense)}`;
                amountsDiv.appendChild(expSpan);
            }
            dayDiv.appendChild(amountsDiv);
        }
        
        gridDaysEl.appendChild(dayDiv);
    }
    
    renderSelectedDayDetails();
}

function formatShorthand(num) {
    if (num >= 100000000) {
        return (num / 100000000).toFixed(1).replace(/\.0$/, '') + '억';
    }
    if (num >= 10000) {
        return (num / 10000).toFixed(1).replace(/\.0$/, '') + '만';
    }
    return num.toLocaleString();
}

function selectCalendarDate(dateStr) {
    state.selectedDateStr = dateStr;
    
    document.querySelectorAll(".calendar-day").forEach(el => {
        if (el.getAttribute("data-date") === dateStr) {
            el.classList.add("selected");
        } else {
            el.classList.remove("selected");
        }
    });
    
    renderSelectedDayDetails();
}

function changeMonth(offset) {
    let month = state.calendarMonth + offset;
    let year = state.calendarYear;
    
    if (month < 0) {
        month = 11;
        year -= 1;
    } else if (month > 11) {
        month = 0;
        year += 1;
    }
    
    state.calendarYear = year;
    state.calendarMonth = month;
    
    renderCalendar();
}

function renderSelectedDayDetails() {
    const titleEl = document.getElementById("selected-date-title");
    const containerEl = document.getElementById("selected-day-transactions");
    const emptyEl = document.getElementById("selected-day-empty");
    if (!titleEl || !containerEl || !emptyEl) return;
    
    const dateStr = state.selectedDateStr;
    const dateObj = new Date(dateStr);
    
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const dayLabel = days[dateObj.getDay()];
    titleEl.innerText = `${dateObj.getFullYear()}년 ${String(dateObj.getMonth() + 1).padStart(2, '0')}월 ${String(dateObj.getDate()).padStart(2, '0')}일 (${dayLabel}) 내역`;
    
    const filtered = state.transactions.filter(t => t.date === dateStr);
    
    containerEl.innerHTML = "";
    
    if (filtered.length === 0) {
        containerEl.style.display = "none";
        emptyEl.style.display = "flex";
        return;
    }
    
    containerEl.style.display = "flex";
    emptyEl.style.display = "none";
    
    filtered.forEach(item => {
        const itemEl = document.createElement("div");
        itemEl.className = "transaction-item";
        itemEl.id = `cal-item-${item.id}`;
        
        const conf = categoryConfigs[item.category] || categoryConfigs['default'];
        const amountPrefix = item.type === 'income' ? '+' : '-';
        const amountClass = item.type === 'income' ? 'income-type' : 'expense-type';
        
        itemEl.innerHTML = `
            <div class="item-left">
                <div class="item-category-badge ${conf.class}">
                    <i class="fa-solid ${conf.icon}"></i>
                </div>
                <div class="item-meta">
                    <h4>${item.category}</h4>
                    <span class="memo-text">${escapeHtml(item.memo)}</span>
                </div>
            </div>
            <div class="item-right">
                <span class="item-amount ${amountClass}">${amountPrefix}${item.amount.toLocaleString()}원</span>
                <button class="btn-delete-item" onclick="deleteTransaction('${item.id}')" aria-label="기록 삭제">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        `;
        containerEl.appendChild(itemEl);
    });
}

