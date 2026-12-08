# Architecture overview

MaliLink uses a modular monolith for the first release. Domain modules own their business rules and persistence boundaries. Background jobs handle slow and retryable work. External services are accessed through adapters.

## Trust boundary
A listing is not proof of ownership. Seller-provided data, official registry evidence, professional findings and platform moderation decisions are stored and presented as distinct evidence classes.

## Payment boundary
The API can record payment intents and verified provider events. It does not custody customer funds. Escrow custody and release are performed by the independent legally appropriate partner under transaction-specific agreements.

## Consistency
Use database transactions for multi-row domain changes, unique constraints for idempotency, and a transactional outbox for events that must be delivered after commit.
