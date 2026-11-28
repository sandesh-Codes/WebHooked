INSERT INTO customers (name, api_key_hash)
VALUES ('Legacy (test data)', 'legacy-no-key-' || gen_random_uuid());

INSERT INTO merchants (customer_id, name)
SELECT id, 'Legacy merchant' FROM customers WHERE name = 'Legacy (test data)';