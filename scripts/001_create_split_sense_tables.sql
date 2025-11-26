-- Create splits table
CREATE TABLE IF NOT EXISTS public.splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  total_amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create participants table
CREATE TABLE IF NOT EXISTS public.participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  split_id UUID NOT NULL REFERENCES public.splits(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  amount_owed DECIMAL(10, 2) DEFAULT 0,
  amount_paid DECIMAL(10, 2) DEFAULT 0,
  consumption_ratio DECIMAL(5, 2) DEFAULT 1.0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create line_items table for detailed expense tracking
CREATE TABLE IF NOT EXISTS public.line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  split_id UUID NOT NULL REFERENCES public.splits(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  category TEXT,
  item_type TEXT CHECK (item_type IN ('individual', 'shared')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create item_participants table for tracking who consumed shared items
CREATE TABLE IF NOT EXISTS public.item_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  line_item_id UUID NOT NULL REFERENCES public.line_items(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  consumption_ratio DECIMAL(5, 2) DEFAULT 1.0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_participants ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies (allowing all operations for now - can be restricted later)
CREATE POLICY "Allow all operations on splits" ON public.splits
  FOR ALL USING (TRUE);

CREATE POLICY "Allow all operations on participants" ON public.participants
  FOR ALL USING (TRUE);

CREATE POLICY "Allow all operations on line_items" ON public.line_items
  FOR ALL USING (TRUE);

CREATE POLICY "Allow all operations on item_participants" ON public.item_participants
  FOR ALL USING (TRUE);
