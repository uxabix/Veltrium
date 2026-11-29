-- Migration 0004: Add unit column to stock_lots and stock_movements

ALTER TABLE stock_lots
  ADD COLUMN IF NOT EXISTS unit text NOT NULL DEFAULT 'pcs';

ALTER TABLE stock_movements
  ADD COLUMN IF NOT EXISTS unit text NOT NULL DEFAULT 'pcs';
