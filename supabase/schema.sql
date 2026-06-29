-- 카테고리 테이블
create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  type text not null check (type in ('income', 'expense')),
  color text not null default '#6366f1',
  icon text not null default '💰',
  created_at timestamptz default now()
);

-- 거래내역 테이블
create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null check (type in ('income', 'expense')),
  amount bigint not null,
  category_id uuid references categories(id) on delete set null,
  description text,
  memo text,
  date date not null,
  is_fixed boolean default false,
  receipt_url text,
  created_at timestamptz default now()
);

-- 예산 테이블
create table budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  category_id uuid references categories(id) on delete cascade,
  amount bigint not null,
  year_month text not null, -- 'YYYY-MM' 형식
  created_at timestamptz default now(),
  unique(user_id, category_id, year_month)
);

-- 고정지출 테이블
create table fixed_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null check (type in ('income', 'expense')),
  amount bigint not null,
  category_id uuid references categories(id) on delete set null,
  description text not null,
  day_of_month int not null check (day_of_month between 1 and 31),
  is_active boolean default true,
  created_at timestamptz default now()
);

-- RLS 활성화
alter table categories enable row level security;
alter table transactions enable row level security;
alter table budgets enable row level security;
alter table fixed_expenses enable row level security;

-- RLS 정책 (본인 데이터만 접근)
create policy "본인 카테고리만" on categories for all using (auth.uid() = user_id);
create policy "본인 거래내역만" on transactions for all using (auth.uid() = user_id);
create policy "본인 예산만" on budgets for all using (auth.uid() = user_id);
create policy "본인 고정지출만" on fixed_expenses for all using (auth.uid() = user_id);

-- 기본 카테고리 자동 생성 함수
create or replace function create_default_categories()
returns trigger as $$
begin
  insert into categories (user_id, name, type, color, icon) values
    (new.id, '급여', 'income', '#22c55e', '💼'),
    (new.id, '부업', 'income', '#16a34a', '💻'),
    (new.id, '용돈', 'income', '#4ade80', '🎁'),
    (new.id, '기타수입', 'income', '#86efac', '📥'),
    (new.id, '식비', 'expense', '#ef4444', '🍽'),
    (new.id, '카페', 'expense', '#f97316', '☕'),
    (new.id, '교통', 'expense', '#3b82f6', '🚌'),
    (new.id, '쇼핑', 'expense', '#8b5cf6', '🛍'),
    (new.id, '주거', 'expense', '#06b6d4', '🏠'),
    (new.id, '의료', 'expense', '#ec4899', '🏥'),
    (new.id, '문화/여가', 'expense', '#f59e0b', '🎬'),
    (new.id, '통신', 'expense', '#64748b', '📱'),
    (new.id, '교육', 'expense', '#0ea5e9', '📚'),
    (new.id, '기타지출', 'expense', '#94a3b8', '📤');
  return new;
end;
$$ language plpgsql security definer;

-- 회원가입 시 기본 카테고리 자동 삽입
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function create_default_categories();
