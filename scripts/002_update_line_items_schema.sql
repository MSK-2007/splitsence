-- Update line_items table to support new item structure with participants tracking
ALTER TABLE public.line_items
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS price DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS quantity INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS total_price DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS participants TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_line_items_split_id ON public.line_items(split_id);
CREATE INDEX IF NOT EXISTS idx_participants_split_id ON public.participants(split_id);
