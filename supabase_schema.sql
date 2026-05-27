-- ==========================================
-- Supabase PostgreSQL Schema & RLS Policies
-- ==========================================
-- 이 스크립트는 Supabase SQL Editor에서 실행하여 가계부 애플리케이션의
-- 데이터 구조를 클라우드에 구성하고, 사용자 보호를 위한 RLS 보안 정책을 활성화합니다.

-- 기존 테이블 삭제 (재실행 가능하도록 CASCADE 설정)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP TABLE IF EXISTS public.repayments CASCADE;
DROP TABLE IF EXISTS public.loans CASCADE;
DROP TABLE IF EXISTS public.transactions CASCADE;
DROP TABLE IF EXISTS public.categories CASCADE;
DROP TABLE IF EXISTS public.investments CASCADE;
DROP TABLE IF EXISTS public.budget CASCADE;

-- 1. 예산 설정 테이블 (User 1:1 관계)
CREATE TABLE public.budget (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    amount NUMERIC NOT NULL DEFAULT 1000000 CHECK (amount >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.budget IS '사용자별 월 지출 예산 금액';

-- 2. 사용자 정의 카테고리 테이블
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE (user_id, name, type)
);

COMMENT ON TABLE public.categories IS '사용자 정의 수입/지출 카테고리 목록';

-- 3. 수입/지출 가계부 거래 내역 테이블
CREATE TABLE public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    category TEXT NOT NULL,
    amount NUMERIC NOT NULL CHECK (amount >= 0),
    memo TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.transactions IS '수입 및 지출 상세 거래 내역';

-- 4. 대출 관리 테이블
CREATE TABLE public.loans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    lender TEXT NOT NULL,
    type TEXT NOT NULL,
    principal NUMERIC NOT NULL CHECK (principal > 0),
    interest_rate NUMERIC NOT NULL CHECK (interest_rate >= 0),
    start_date DATE NOT NULL,
    term_months INTEGER NOT NULL CHECK (term_months > 0),
    repayment_type TEXT NOT NULL CHECK (repayment_type IN ('equal_principal', 'equal_payment', 'bullet')),
    current_balance NUMERIC NOT NULL CHECK (current_balance >= 0),
    memo TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.loans IS '대출 계좌 및 계약 정보';

-- 5. 대출 상환 내역 테이블
CREATE TABLE public.repayments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    loan_id UUID NOT NULL REFERENCES public.loans(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    principal_paid NUMERIC NOT NULL CHECK (principal_paid >= 0),
    interest_paid NUMERIC NOT NULL CHECK (interest_paid >= 0),
    total_amount NUMERIC NOT NULL CHECK (total_amount >= 0),
    type TEXT NOT NULL CHECK (type IN ('regular', 'interim')),
    memo TEXT DEFAULT '',
    auto_log_to_ledger BOOLEAN NOT NULL DEFAULT TRUE,
    ledger_tx_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.repayments IS '대출 상환금 납입 내역';

-- 6. 투자 자산 테이블
CREATE TABLE public.investments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    name TEXT NOT NULL,
    amount NUMERIC NOT NULL CHECK (amount >= 0),
    memo TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.investments IS '사용자 등록 투자금 및 자산 내역';


-- ==========================================
-- ROW LEVEL SECURITY (RLS) 활성화 및 정책 설정
-- ==========================================
-- 다른 사용자의 데이터를 조회하거나 조작할 수 없도록 강제합니다.

ALTER TABLE public.budget ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repayments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;

-- [budget 정책]
CREATE POLICY "Allow individual select on budget" ON public.budget FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow individual insert on budget" ON public.budget FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual update on budget" ON public.budget FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual delete on budget" ON public.budget FOR DELETE USING (auth.uid() = user_id);

-- [categories 정책]
CREATE POLICY "Allow individual select on categories" ON public.categories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow individual insert on categories" ON public.categories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual update on categories" ON public.categories FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual delete on categories" ON public.categories FOR DELETE USING (auth.uid() = user_id);

-- [transactions 정책]
CREATE POLICY "Allow individual select on transactions" ON public.transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow individual insert on transactions" ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual update on transactions" ON public.transactions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual delete on transactions" ON public.transactions FOR DELETE USING (auth.uid() = user_id);

-- [loans 정책]
CREATE POLICY "Allow individual select on loans" ON public.loans FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow individual insert on loans" ON public.loans FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual update on loans" ON public.loans FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual delete on loans" ON public.loans FOR DELETE USING (auth.uid() = user_id);

-- [repayments 정책]
CREATE POLICY "Allow individual select on repayments" ON public.repayments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow individual insert on repayments" ON public.repayments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual update on repayments" ON public.repayments FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual delete on repayments" ON public.repayments FOR DELETE USING (auth.uid() = user_id);

-- [investments 정책]
CREATE POLICY "Allow individual select on investments" ON public.investments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow individual insert on investments" ON public.investments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual update on investments" ON public.investments FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow individual delete on investments" ON public.investments FOR DELETE USING (auth.uid() = user_id);


-- ==========================================
-- 신규 회원가입 시 기본 데이터 자동 생성 트리거
-- ==========================================
-- 신규 유저 생성 시 default 가계부 기본값(예산, 카테고리)을 자동으로 추가합니다.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER -- 슈퍼유저 권한으로 실행되어 RLS를 우회하고 데이터를 삽입합니다.
AS $$
BEGIN
    -- 1) 기본 예산 설정 (1,000,000원)
    INSERT INTO public.budget (user_id, amount)
    VALUES (new.id, 1000000);

    -- 2) 기본 지출 카테고리 설정
    INSERT INTO public.categories (user_id, name, type)
    VALUES
        (new.id, '식비', 'expense'),
        (new.id, '교통', 'expense'),
        (new.id, '쇼핑', 'expense'),
        (new.id, '문화생활', 'expense'),
        (new.id, '주거/통신', 'expense'),
        (new.id, '기타', 'expense'),
        (new.id, '대출상환', 'expense');

    -- 3) 기본 수입 카테고리 설정
    INSERT INTO public.categories (user_id, name, type)
    VALUES
        (new.id, '월급', 'income'),
        (new.id, '부수입', 'income'),
        (new.id, '용돈', 'income'),
        (new.id, '기타', 'income');

    RETURN new;
END;
$$;

-- 트리거 바인딩 (auth.users 레코드 삽입 후 실행)
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
