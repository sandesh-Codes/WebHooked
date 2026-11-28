UPDATE endpoints
SET merchant_id = (SELECT id FROM merchants WHERE name = 'Legacy merchant')
WHERE merchant_id IS NULL;