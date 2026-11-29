-- Migration 0003: Component catalog enhancements
-- Adds subcategory hierarchy (parent_id on component_categories) and
-- image URL, notes, and supplier fields on components.

ALTER TABLE component_categories
  ADD COLUMN IF NOT EXISTS parent_id bigint REFERENCES component_categories (id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS component_categories_parent_id_idx
  ON component_categories (parent_id);

ALTER TABLE components
  ADD COLUMN IF NOT EXISTS image_url text CHECK (image_url IS NULL OR image_url ~* '^https?://');

ALTER TABLE components
  ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '';

ALTER TABLE components
  ADD COLUMN IF NOT EXISTS supplier_name text NOT NULL DEFAULT '';

ALTER TABLE components
  ADD COLUMN IF NOT EXISTS supplier_url text CHECK (supplier_url IS NULL OR supplier_url ~* '^https?://');

ALTER TABLE components
  ADD COLUMN IF NOT EXISTS supplier_part_number text NOT NULL DEFAULT '';
