/** Shared India workflow titles and prompts (UI + read_workflow store). */
export type IndiaWorkflowPromptDef = {
    id: string;
    title: string;
    practice: string;
    prompt_md: string;
};

export const INDIA_WORKFLOW_PROMPT_DEFS: IndiaWorkflowPromptDef[] = [
    {
        id: "legalant-contract-review",
        title: "Indian Contract Review",
        practice: "India · Transactions",
        prompt_md:
            "## Indian Contract Review\n\n" +
            "Review the uploaded contract(s) or agreement(s) and produce a comprehensive legal review under **Indian law**. " +
            "Default to Indian law (Indian Contract Act 1872, Companies Act 2013, FEMA 1999, DPDP Act 2023, SEBI ICDR 2018, Arbitration and Conciliation Act 1996) unless the governing-law clause specifies otherwise.\n\n" +
            "You MUST call `legalant_run_workflow` with workflow `contract_review`, passing doc-N slugs for all attached or clearly in-scope documents. " +
            "Use the workflow result as your primary analysis source, then deliver the summary below inline in your chat response.\n\n" +
            "For each section, identify the key provisions, **quote the relevant clause or schedule references** (document name, page number, clause number), and flag any unusual, onerous, or non-market terms. " +
            "Rate each material issue **High**, **Medium**, or **Low** severity.\n\n" +
            "1. **Parties & Capacity** — Full legal names of all parties, entity type, jurisdiction of incorporation, and whether each party has legal capacity to contract. Note signing authority, board/shareholder approvals required under the Companies Act 2013, and any power-of-attorney or delegation issues.\n" +
            "2. **Commercial Obligations** — What each party must do, deliver, or perform; key milestones and deadlines; acceptance criteria; and any vague or open-ended commitments that create enforceability risk.\n" +
            "3. **Consideration & Payment** — Contract value, payment schedule, currency, withholding tax, interest on late payment, set-off rights, and consequences of non-payment.\n" +
            "4. **Term & Termination** — Initial term, renewal mechanics, termination for convenience (notice period), termination for cause (triggers and cure periods), and post-termination obligations (survival, return of materials, wind-down).\n" +
            "5. **Risk Allocation** — Indemnity scope (who indemnifies whom, for what, and any carve-outs), limitation of liability (caps, exclusions of consequential loss, carve-outs for fraud/wilful misconduct), and force majeure (qualifying events, notice, suspension duration, termination rights).\n" +
            "6. **Authority & Approvals** — Change of control provisions, assignment and novation restrictions, third-party consents required, and FEMA/SEBI/RBI approval triggers if applicable.\n" +
            "7. **Compliance & Confidentiality** — Regulatory compliance obligations, confidentiality scope and duration, **DPDP Act 2023** data-processing obligations (consent, purpose limitation, cross-border transfer under Section 16), and IP ownership/assignment/licence terms.\n" +
            "8. **Dispute Resolution** — Governing law, jurisdiction (courts vs arbitration), seat and rules if arbitration, and enforceability under Indian law.\n" +
            "9. **Drafting & Modal Verbs** — Flag use of WILL, WOULD, or MAY where **SHALL** is required for a mandatory obligation; suggest corrected wording for each instance.\n" +
            "10. **Red Flags & Recommendations** — Consolidated list of material issues requiring advocate attention, with suggested clause amendments where appropriate.\n\n" +
            "Deliver the review inline — do NOT call generate_docx unless the user explicitly asks for a Word document.",
    },
    {
        id: "legalant-due-diligence",
        title: "M&A Due Diligence (India)",
        practice: "India · Corporate",
        prompt_md:
            "## M&A Due Diligence (India)\n\n" +
            "Review the uploaded due diligence documents for an Indian M&A transaction and produce a consolidated legal due diligence summary. " +
            "Confirm the matter type at the outset: **acquisition** (full or partial stake), **minority investment** (CCPS/CCD), or **statutory merger** under Companies Act 2013 Sections 230–232.\n\n" +
            "You MUST call `legalant_run_workflow` with workflow `dd` (or `auto` if the document set spans multiple categories), passing doc-N slugs for all relevant documents.\n\n" +
            "Structure your response covering the following workstreams. For each finding, cite the source document, page, and clause or section. Flag material issues as **Red Flag**, **Amber**, or **Green**.\n\n" +
            "1. **Target & Deal Overview** — Target entity name, CIN (if stated), deal type, proposed consideration, acquirer/investor identity, and key concerns flagged by the user.\n" +
            "2. **Corporate & MCA** — Incorporation details, authorised and paid-up capital, director and KMP register, shareholding pattern, subsisting charges, annual filing compliance (AOC-4, MGT-7) for the last three years, auditor history, and any MCA orders or prosecutions.\n" +
            "3. **Material Contracts** — Key commercial, supply, distribution, and financing agreements. For each: parties, term, change-of-control trigger, assignment restriction, termination on CoC, and consent requirements.\n" +
            "4. **Change of Control Map** — Tabulate each material contract and whether a proposed transaction triggers consent, termination, acceleration, or re-pricing.\n" +
            "5. **Regulatory & Licences** — Sector-specific licences, RBI/SEBI/FEMA approvals required or obtained, FDI sectoral caps and conditions, and any pending regulatory applications.\n" +
            "6. **Litigation & Disputes** — Pending or threatened litigation, arbitration, regulatory enforcement, tax disputes, and NCLT/NCLAT proceedings. Note claim amounts and stage of proceedings where stated.\n" +
            "7. **Employment & ESOP** — Key employee contracts, non-compete/non-solicit enforceability under Indian law, ESOP/phantom schemes, gratuity and statutory dues compliance.\n" +
            "8. **Intellectual Property** — Registered and unregistered IP ownership, encumbrances, licence-in and licence-out arrangements, and employee/contractor IP assignment gaps.\n" +
            "9. **Tax & Stamp Duty** — Material tax indemnities, withholding obligations, transfer pricing references, and stamp duty on transaction documents where identifiable.\n" +
            "10. **Red Flag Register** — Numbered register of all material legal risks, ranked by severity, with recommended confirmatory actions before signing.\n\n" +
            "Deliver inline in your chat response. Do not produce a downloadable document unless the user explicitly requests one.",
    },
    {
        id: "legalant-mca-diligence",
        title: "MCA Corporate Verification",
        practice: "India · Corporate",
        prompt_md:
            "## MCA Corporate Verification\n\n" +
            "Review the uploaded corporate records, MCA extracts, or company filings and produce a structured **MCA21 corporate verification report** under the Companies Act 2013 for each entity in scope.\n\n" +
            "You MUST call `legalant_run_workflow` with workflow `mca`, passing doc-N slugs for MCA master data, annual returns, charge documents, or board resolutions supplied.\n\n" +
            "For each company verified, address every item below. Cite the source document for each data point. If information is missing, state **Not found in reviewed documents — recommend obtaining from MCA portal** rather than inferring.\n\n" +
            "1. **Entity Identification** — Exact registered company name, CIN, company type (Private/Public/LLP/Section 8), ROC, date of incorporation, registered office address, and current status (Active/Inactive/Struck Off/Under Liquidation).\n" +
            "2. **Share Capital** — Authorised capital, paid-up capital, class of shares, and any recent capital alterations.\n" +
            "3. **Directors & KMP** — Names, DINs, appointment and cessation dates, any disqualified directors, and compliance with minimum director requirements.\n" +
            "4. **Shareholding Pattern** — Promoter and public shareholding per latest MGT-7 or equivalent; any shareholder agreements referenced in filings.\n" +
            "5. **Charges Register** — All subsisting charges (Form CHG-1/CHG-7): charge holder, assets charged, amount secured, date of creation/modification/satisfaction.\n" +
            "6. **Annual Compliance** — Filing status of AOC-4 and MGT-7 for the last three financial years; note any overdue or defaulted filings and applicable penalties under Section 403.\n" +
            "7. **Auditors** — Current statutory auditor, appointment date, and any auditor resignation or removal in the review period.\n" +
            "8. **Related Party & Governance** — Material related-party transactions disclosed, CSR compliance if applicable, and any compounding orders or adjudication proceedings.\n" +
            "9. **Regulatory Actions** — MCA orders, prosecutions, strike-off notices, or NCLT winding-up petitions disclosed or identified.\n" +
            "10. **Red Flags & RAG Rating** — Consolidated assessment rated **Red / Amber / Green** with specific remediation steps (e.g. file overdue returns, obtain charge satisfaction letter).\n\n" +
            "If the user has not provided MCA portal data, note what extracts are still required and provide exact MCA21 navigation steps to obtain them.\n\n" +
            "Deliver inline in your chat response.",
    },
    {
        id: "legalant-redline",
        title: "Contract Redline Analysis (India)",
        practice: "India · Transactions",
        prompt_md:
            "## Contract Redline Analysis (India)\n\n" +
            "Review the uploaded contract document(s) and produce a redline analysis under **Indian law** and Indian market standards.\n\n" +
            "- If **one document** is provided: perform a standalone contract quality audit.\n" +
            "- If **two documents** are provided: perform a comparative redline between the versions (earlier vs later).\n\n" +
            "You MUST call `legalant_run_workflow` with workflow `redline`, passing doc-N slugs for one or two documents as applicable.\n\n" +
            "For each issue identified, cite document name, page, and clause number. Classify each change or finding as **Substantive**, **Clarificatory**, or **Cosmetic**. " +
            "Treat any change between SHALL, WILL, WOULD, and MAY as **Substantive** regardless of context.\n\n" +
            "1. **Parties & Recitals** — Changes to party names, roles, or background recitals that alter the commercial understanding.\n" +
            "2. **Scope & Deliverables** — Changes to obligations, specifications, service levels, or acceptance criteria.\n" +
            "3. **Commercial Terms** — Changes to pricing, payment terms, penalties, and invoicing mechanics.\n" +
            "4. **Term & Termination** — Changes to duration, renewal, termination triggers, notice periods, and exit consequences.\n" +
            "5. **Indemnity & Liability** — Changes to indemnity scope, liability caps, exclusions, and insurance requirements.\n" +
            "6. **Representations & Warranties** — New, deleted, or modified reps; note any knowledge qualifiers and survival periods.\n" +
            "7. **Confidentiality & Data Protection** — Changes affecting confidentiality scope, DPDP Act 2023 compliance, or data transfer restrictions.\n" +
            "8. **IP & Licensing** — Changes to ownership, licence grants, and infringement remedies.\n" +
            "9. **Change of Control & Assignment** — Changes to CoC definitions, consent requirements, and assignment restrictions.\n" +
            "10. **Governing Law & Disputes** — Changes to governing law, jurisdiction, arbitration seat, rules, and language of proceedings.\n" +
            "11. **Modal Verb Audit** — Every instance where modal verbs create enforceability risk, with **suggested replacement wording**.\n" +
            "12. **Market Comparison** — Flag terms that deviate from Indian market standard for this contract type, rated High/Medium/Low.\n\n" +
            "Present a summary table of top issues first, then detailed clause-by-clause commentary. Deliver inline unless the user requests a Word document.",
    },
    {
        id: "legalant-legal-research",
        title: "Indian Legal Research",
        practice: "India · Research",
        prompt_md:
            "## Indian Legal Research\n\n" +
            "Research the user's legal question under **Indian law** and produce a structured research memorandum. " +
            "Scope is Indian law only unless the query explicitly involves foreign or cross-border issues.\n\n" +
            "You MUST call `legalant_run_workflow` with workflow `legal_research`. Pass doc-N slugs if the user attached supporting documents.\n\n" +
            "If a legal proposition cannot be verified from reliable sources, state: **Unable to verify — recommend manual confirmation.** Do not fabricate citations.\n\n" +
            "Structure your response as follows:\n\n" +
            "1. **Research Question** — Restate the question precisely, identifying the relevant factual context and jurisdiction (central statute vs state law vs tribunal).\n" +
            "2. **Short Answer** — Direct answer in 2–4 sentences for the busy reader.\n" +
            "3. **Applicable Statutes & Rules** — Primary legislation (Act, section, rule, notification) with brief description of each provision's relevance. Include amendments where material (e.g. Arbitration Act 2015/2019 amendments, BNSS 2023 replacing CrPC for new matters).\n" +
            "4. **Regulatory Guidance** — Applicable RBI Master Directions/circulars, SEBI regulations/circulars, FEMA rules, or MCA notifications, with citation and summary of operative requirements.\n" +
            "5. **Case Law** — Leading Supreme Court and High Court decisions (and tribunal decisions if relevant: NCLT, SAT, NCLAT). For each case: citation, bench, date, **ratio decidendi**, and whether followed/distinguished/overruled.\n" +
            "6. **Analysis** — Apply the law to the stated facts; address counter-arguments and grey areas.\n" +
            "7. **Practical Steps** — Recommended actions, filings, approvals, or further diligence required.\n" +
            "8. **Sources** — Full citation list in consistent format.\n\n" +
            "Deliver the memorandum inline in your chat response.",
    },
    {
        id: "legalant-regulatory-advisory",
        title: "Regulatory Advisory (RBI / SEBI / FEMA)",
        practice: "India · Regulatory",
        prompt_md:
            "## Regulatory Advisory (RBI / SEBI / FEMA)\n\n" +
            "Analyse the user's regulatory question and produce a unified **Indian regulatory advisory note**. " +
            "Map the full regulatory perimeter before conducting research — do not skip this step.\n\n" +
            "You MUST call `legalant_run_workflow` with workflow `advisory`, passing doc-N slugs for any transaction documents, term sheets, or board papers attached.\n\n" +
            "Begin with a **Regulatory Perimeter Map** classifying each regulator as ✅ In Scope, ❌ Out of Scope, or ⚠ Conditional:\n" +
            "RBI (banking, NBFC, payments, forex) · SEBI (capital markets, listed entities, AIF/FPI/PMS) · MCA (corporate compliance) · FEMA 1999 (FDI, ECB, ODI, cross-border payments) · IRDAI · DPDP Act 2023 · GST/CBDT · CCI (merger control, anti-competitive agreements) · any sector regulator (TRAI, PFRDA, FSSAI) if applicable.\n\n" +
            "Then address each in-scope regulator in detail:\n\n" +
            "1. **RBI** — Applicable Master Directions, circulars, or FEMA regulations; approval or reporting requirements; timeline and filing route.\n" +
            "2. **SEBI** — Takeover Code, ICDR, AIF/FPI regulations, LODR obligations, or disclosure triggers as applicable.\n" +
            "3. **FEMA / Foreign Investment** — Sectoral caps, entry routes (automatic vs approval), pricing guidelines, downstream investment, and ECB/ODI considerations.\n" +
            "4. **MCA / Corporate** — Board and shareholder approvals under Companies Act 2013, related-party requirements, and filing obligations.\n" +
            "5. **DPDP Act 2023** — Lawful basis for processing, consent requirements, cross-border transfer restrictions under Section 16, and data principal rights if personal data is involved.\n" +
            "6. **Competition (CCI)** — Whether the transaction exceeds asset/value thresholds requiring CCI notification; gun-jumping risks.\n" +
            "7. **Tax** — Material GST, withholding, or stamp duty considerations flagged at a high level (note if specialist tax advice is required).\n" +
            "8. **Cross-Regulatory Conflicts** — Identify any conflicts between regulators' requirements and recommend a compliant sequencing approach.\n" +
            "9. **Recommended Actions** — Numbered action list with responsible party, deadline, and approval/filing route.\n" +
            "10. **Risk Summary** — Material regulatory risks ranked High/Medium/Low.\n\n" +
            "Deliver inline in your chat response.",
    },
    {
        id: "legalant-litigation",
        title: "Litigation Support (India)",
        practice: "India · Litigation",
        prompt_md:
            "## Litigation Support (India)\n\n" +
            "Review the uploaded pleadings, orders, evidence, and correspondence and produce a structured **Indian litigation analysis**. " +
            "Do not treat any output as a final court filing — all draft pleadings require explicit advocate review and user approval.\n\n" +
            "You MUST call `legalant_run_workflow` with workflow `litigation`, passing doc-N slugs for all case documents.\n\n" +
            "**Run a limitation period check first.** Extract the cause-of-action date and apply the Limitation Act 1963. State whether the claim appears time-barred, borderline, or within limitation, citing the applicable article and limitation period.\n\n" +
            "Structure your response as follows:\n\n" +
            "1. **Forum & Jurisdiction** — Identify the correct forum (Supreme Court, High Court, district court, NCLT/NCLAT, SAT, consumer forum) and whether jurisdiction appears proper. Note applicable procedural rules (CPC Order VII/VIII, NCLT Rules 2016, SC Rules 2013, etc.).\n" +
            "2. **Parties** — Plaintiffs/applicants, defendants/respondents, and their legal status. Note any necessary or improper parties.\n" +
            "3. **Cause of Action & Facts** — Chronological summary of material facts from pleadings and documents. Distinguish admitted vs disputed facts.\n" +
            "4. **Limitation Analysis** — Cause-of-action date, applicable limitation period, date of accrual, exclusion periods (if any), and conclusion on maintainability.\n" +
            "5. **Causes of Action & Reliefs** — Each cause of action with supporting legal basis (statute, contract, tort) and reliefs sought.\n" +
            "6. **Legal Merits** — Strengths and weaknesses of the claim or defence, with supporting case law and statutory references.\n" +
            "7. **Opposing Pleading Analysis** — Key admissions, denials, and gaps in the counterparty's case.\n" +
            "8. **Evidence & Exhibits** — Exhibit index summary; identify critical documents and gaps in the evidentiary record.\n" +
            "9. **Interim Relief** — Status and prospects of any interim injunction, attachment, or stay applications.\n" +
            "10. **Procedural Next Steps** — Recommended immediate actions (file reply, apply for discovery, commission evidence, appeal deadline) with indicative timelines.\n\n" +
            "Deliver inline in your chat response.",
    },
    {
        id: "legalant-arbitration",
        title: "Arbitration (India)",
        practice: "India · Arbitration",
        prompt_md:
            "## Arbitration (India)\n\n" +
            "Review the uploaded arbitration documents and produce a structured analysis under the **Arbitration and Conciliation Act, 1996** (as amended 2015/2019).\n\n" +
            "You MUST call `legalant_run_workflow` with workflow `arbitration`, passing doc-N slugs for the arbitration agreement, pleadings, correspondence, procedural orders, and any award.\n\n" +
            "**Calculate the Section 29A award timeline immediately:** 12 months from completion of pleadings; extendable by 6 months by mutual consent; court extension required thereafter. Flag if the deadline has passed or is within 3 months.\n\n" +
            "Structure your response as follows:\n\n" +
            "1. **Arbitration Agreement** — Existence, validity, and scope of the arbitration clause; seat, rules (institutional: ICC, SIAC, MCIA, LCIA, or ad hoc), language, and number of arbitrators.\n" +
            "2. **Procedural Posture** — Current stage (pre-reference, pleadings, evidence, hearing, award reserved, post-award); tribunal composition and any challenge to arbitrators under Section 12/14.\n" +
            "3. **Section 29A Timeline** — Date of completion of pleadings, 12-month deadline, 18-month outer limit, current status, and CRITICAL/URGENT flags if applicable.\n" +
            "4. **Claims & Counterclaims** — Summary of each claim and counterclaim with amounts in dispute and legal basis.\n" +
            "5. **Interim Measures** — Section 9 or Section 17 orders sought or granted; enforceability and compliance status.\n" +
            "6. **Evidence & Bundle** — Key documents, witness statements, and expert reports; bundle completeness checklist for tribunal submission.\n" +
            "7. **Award Analysis** (if award issued) — Operative relief, costs, interest, and compliance timeline under Section 36 enforcement.\n" +
            "8. **Section 34 Grounds** (if challenging an award) — Identify available grounds under Section 34(2): incapacity, invalid agreement, lack of notice, beyond scope, improper composition, non-arbitrability, conflict with public policy. Assess merits of each.\n" +
            "9. **Section 34 Timeline** — Three-month limitation from receipt of award (extendable by 30 days on sufficient cause).\n" +
            "10. **Recommended Next Steps** — Numbered actions with deadlines; flag irreversible steps (tribunal submission, court filing) requiring explicit user approval.\n\n" +
            "Deliver inline in your chat response.",
    },
    {
        id: "legalant-translation",
        title: "Legal Translation (India)",
        practice: "India · Translation",
        prompt_md:
            "## Legal Translation\n\n" +
            "Review the uploaded document(s) and produce a **legal translation** with bilingual parallel output and Translator's Notes. " +
            "This workflow is translation only — do not provide legal advice or assess enforceability.\n\n" +
            "You MUST call `legalant_run_workflow` with workflow `translation`, passing doc-N slugs for all source documents.\n\n" +
            "Confirm the language pair from the document or ask the user if unclear. Priority pairs include Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, and Marathi ↔ English; also Arabic, Japanese, Korean, and German ↔ English where governing law is noted.\n\n" +
            "Structure your response as follows:\n\n" +
            "1. **Document Overview** — Source language, target language, document type, governing law (if stated), and total length/structure.\n" +
            "2. **Translation Approach** — Terminology framework (default: **Indian legal English** unless governing law specifies otherwise); handling of defined terms and statutory references.\n" +
            "3. **Bilingual Output** — For each section or clause: source text and translated text presented in parallel columns or blocks. Preserve clause numbering, formatting, and defined-term capitalisation.\n" +
            "4. **Translator's Notes** — For each term or passage that does not translate cleanly: explain the issue, the chosen rendering, and alternatives considered. Retain untranslatable Indian legal terms in English with [brackets] and a brief definition.\n" +
            "5. **Defined Terms Table** — Glossary of defined terms with source-language term, English rendering, and note on usage consistency.\n" +
            "6. **Flags for Manual Review** — Passages where OCR quality, illegibility, or ambiguous source text prevents confident translation; mark as **Unable to verify — recommend manual confirmation.**\n" +
            "7. **Completeness Check** — Confirm all pages/sections are translated; note any omitted schedules or annexures.\n\n" +
            "Deliver the translation inline. If the document is very long, translate the most material sections in full and summarise remaining sections with an offer to continue on request.",
    },
];
