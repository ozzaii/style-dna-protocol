// FROM A VERIFIED STYLE DNA RECORD TO C2PA ASSERTIONS (docs/dna-c2pa.md): what a label or a
// distributor puts in a track's Content Credentials so the artist's stated terms travel with the audio.
// Run it only on a record verifyDna passed; it reads, it never checks.

/** How a stated term reads as a CAWG training-and-data-mining `use` (cawg.io/training-and-data-mining/1.1). */
const useOf = (term) => {
  if (term?.answer === "no") return { use: "notAllowed" };
  if (term?.answer === "yes" && !term.condition) return { use: "allowed" };
  // A yes within a condition, and an ask, are constrained: CAWG reads constrained alone as notAllowed.
  const constraint_info =
    term?.answer === "yes"
      ? `only within the artist's condition: ${term.condition}`
      : "ask the artist first";
  return { use: "constrained", constraint_info };
};

/**
 * THE ASSERTIONS, in the shape a C2PA manifest definition lists them (`{ label, data }`):
 * `cawg.training-mining` from their training term (and their voice, likeness, style and research
 * terms under BRAVOH's own keys), and `ai.bravoh.style-dna` pointing back to the signed record and its status list.
 */
export const c2paAssertionsOf = (document, { record, status, keys }) => {
  const terms = document.terms ?? {};
  const training = useOf(terms.training);
  return [
    {
      label: "cawg.training-mining",
      data: {
        entries: {
          "cawg.ai_training": training,
          "cawg.ai_generative_training": training,
          "ai.bravoh.voice": useOf(terms.voice),
          "ai.bravoh.likeness": useOf(terms.likeness),
          "ai.bravoh.style": useOf(terms.style),
          "ai.bravoh.research": useOf(terms.research),
        },
      },
    },
    {
      label: "ai.bravoh.style-dna",
      data: {
        version: document.version,
        id: document.id,
        made: document.made,
        subject: document.subject,
        grant: document.grant,
        record,
        status,
        keys,
      },
    },
  ];
};
