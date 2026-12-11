# BRAVOH Style DNA protocol

An open, signed record of who a creator is and what they allow AI to do with their work: a musician, a
brand, an agency's client. BRAVOH issues the records; anyone can check them offline, with no account.

- **The record** (`bravoh.dna/6`): who they are now, what they turn down, where they are going, their
  stated terms for AI use (`voice`, `likeness`, `style`, `training`, `research`: yes, no or ask), and
  the consent it was made under. A detached JWS over canonical JSON.
- **The status list**: BRAVOH's signed allow-list of the consents that still stand. What it does not
  name fails closed: a withdrawn artist, a revoked share.
- **Share links and agent context**: a label or agency passes one DNA to a named third party by a link that
  expires and can be taken back, as JSON or as signed Markdown an AI agent loads as context.
- **Signed originals**: an issuer (a collecting society, a label, BRAVOH), each with its own keys, signs
  that a file carries its release. A sound match is only ever a lead, never proof.

## Live endpoints

- Keys (JWKS): <https://studio.bravoh.ai/api/auth/jwks>
- Status list: <https://studio.bravoh.ai/api/dna/status>
- Record schema (JSON Schema): <https://studio.bravoh.ai/api/dna/schema>

## Check a file

```bash
curl -s https://studio.bravoh.ai/api/auth/jwks > jwks.json
curl -s https://studio.bravoh.ai/api/dna/status > status.json
node packages/dna-verify/cli.mjs their-style-dna.json --jwks jwks.json --status status.json
node packages/dna-verify/cli.mjs client-context.md --jwks jwks.json --status status.json
```

Node 22, no dependencies. Exit 0 means it passed. A refusal names its reason: `bad-signature`,
`revoked`, `withdrawn`, `expired` and so on.

## What is here

- [`docs/dna-spec.md`](docs/dna-spec.md): the specification. It covers the record, the status list,
  share links, brands and clients, agent context, sound, signed originals, verification, and what a
  reader must honour.
- [`docs/dna-ddex-proposal.md`](docs/dna-ddex-proposal.md): the proposal to carry consent and
  signed-original references in DDEX ERN.
- [`packages/dna-verify`](packages/dna-verify): the reference verifier, `@bravoh/dna-verify`.

This repository is published from BRAVOH's main tree. The verifier's tests run in BRAVOH's CI on every
change. Issues and proposals are welcome.

Licence: Apache-2.0.
