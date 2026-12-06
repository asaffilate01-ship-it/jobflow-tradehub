/**
 * Matching traders are entitled to a lead notice, not to a customer's exact
 * address, full postcode, or unreviewed free-text title. The server decides
 * who may receive it; this module controls only safe human-readable copy.
 */
export function privateJobLeadAlert(): { title: string; body: string } {
  return {
    title: "New Craftvaro project lead",
    body: "A matching trade project is available. Sign in to review the permitted details and express interest.",
  };
}
