-- Keep ticket numbers increasing even when the latest ticket is deleted.
CREATE SEQUENCE "ticket_number_seq" AS BIGINT;

SELECT setval(
  '"ticket_number_seq"',
  COALESCE(MAX(SUBSTRING("ticketNumber" FROM '^INC-([0-9]+)$')::BIGINT), 1000),
  true
)
FROM "Ticket";
