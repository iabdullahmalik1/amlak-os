/** Readable addresses for every side of the platform. Each one opens the same build as /demo/ in that role, so a link
    such as /bank/ can be shared on its own. Customers use the Amlak app at /investor/ (the same build as /app/), and the
    operations team uses /admin/ (the same build as /team/). */
export const ROLE_PATHS: Record<string, string> = {
  agent: "broker", agency: "brokerage", bank: "bank", developer: "developer", supplier: "supplier",
  valuer: "valuer", trustee: "trustee", pm: "property-manager", consultant: "project-consultant",
  takaful: "takaful", escrow: "escrow", issuer: "issuer", fundadmin: "fund-admin", institution: "institution", lp: "market-maker",
  telco: "telco", employer: "employer", dld: "dld", vara: "vara", cbuae: "cbuae",
};
