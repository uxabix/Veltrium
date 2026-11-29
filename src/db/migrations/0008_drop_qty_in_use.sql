-- Quantity on hand lives in inventory lots, not on the component model.
DELETE FROM component_attribute_values
WHERE attribute_definition_id IN (
  SELECT id FROM attribute_definitions WHERE code = 'qty_in_use'
);

DELETE FROM attribute_definitions WHERE code = 'qty_in_use';
