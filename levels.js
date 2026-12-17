// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

export const GAME_DATE = "2026-07-21";

// What the player starts with: just the package and an empty rule. An empty body admits everyone.
export const BLANK_POLICY = `package tsa

allow if {
    # Write your conditions here.
}
`;

// Each level's `solution` is a reference answer. It is never shown to the player; it builds on the previous level's.
// `mode` picks the rule the game evaluates: "allow" (a boolean) or "deny" (a set of messages; admitted if empty).
export const levels = [
  {
    id: 1,
    mode: "allow",
    day: "Day 1",
    name: "ID Required",
    briefing: `Checkpoint directive: effective immediately

All travelers must present a valid government-issued
photo ID before proceeding through security.

Accepted documents:
  • State Identification Card
  • Driver License
  • Passport

No ID — no entry.`,
    solution: `package tsa

default allow = false

# Level 1: Traveler must present a government-issued photo ID.
allow if {
    some doc in input.documents
    doc.document_type in {"State Identification Card", "Driver License", "Passport"}
}`,
    travelers: [
      {
        name: "Jane Doe",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "State Identification Card",
              issuing_state: "California",
              name: { last: "DOE", first: "JANE" },
              expiration_date: "2028-05-15",
              real_id_compliant: true
            }
          ],
          bags: []
        }
      },
      {
        name: "Marcus Webb",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Passport",
              issuing_country: "USA",
              name: { last: "WEBB", first: "MARCUS" },
              expiration_date: "2029-11-03",
              real_id_compliant: true
            }
          ],
          bags: []
        }
      },
      {
        name: "Priya Sharma",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [],
          bags: []
        }
      }
    ]
  },

  {
    id: 2,
    mode: "allow",
    day: "Day 2",
    name: "Expiration Check",
    briefing: `Updated directive

In addition to a valid photo ID, the document
must not be expired.

Verify the expiration_date field on each ID.
Expired documents are grounds for denial.

Today's date: ${GAME_DATE}`,
    solution: `package tsa

default allow = false

valid_id_types := {"State Identification Card", "Driver License", "Passport"}

# Level 2: ID must exist and must not be expired.
allow if {
    some doc in input.documents
    doc.document_type in valid_id_types
    doc.expiration_date >= input.today
}
`,
    travelers: [
      {
        name: "Chen Wei",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Driver License",
              issuing_state: "Texas",
              name: { last: "WEI", first: "CHEN" },
              expiration_date: "2027-08-20",
              real_id_compliant: true
            }
          ],
          bags: []
        }
      },
      {
        name: "Olga Petrov",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "State Identification Card",
              issuing_state: "New York",
              name: { last: "PETROV", first: "OLGA" },
              expiration_date: "2024-03-01",
              real_id_compliant: true
            }
          ],
          bags: []
        }
      },
      {
        name: "Derek Flint",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Passport",
              issuing_country: "USA",
              name: { last: "FLINT", first: "DEREK" },
              expiration_date: "2030-06-30",
              real_id_compliant: true
            }
          ],
          bags: []
        }
      }
    ]
  },

  {
    id: 3,
    mode: "allow",
    day: "Day 3",
    name: "REAL ID Enforcement",
    briefing: `REAL ID Act now in effect

Standard state IDs are no longer accepted unless
they are REAL ID compliant (gold star marking).

Accepted for domestic air travel:
  • REAL ID compliant Driver License / State ID
    (real_id_compliant: true)
  • US Passport (always qualifies)

Non-compliant IDs are grounds for denial.`,
    solution: `package tsa

default allow = false

valid_id_types := {"State Identification Card", "Driver License", "Passport"}

real_id_or_passport(doc) if doc.document_type == "Passport"
real_id_or_passport(doc) if doc.real_id_compliant == true

# Level 3: ID must be valid, non-expired, and REAL ID compliant or a Passport.
allow if {
    some doc in input.documents
    doc.document_type in valid_id_types
    doc.expiration_date >= input.today
    real_id_or_passport(doc)
}
`,
    travelers: [
      {
        name: "Sara Nkosi",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Driver License",
              issuing_state: "Georgia",
              name: { last: "NKOSI", first: "SARA" },
              expiration_date: "2028-01-15",
              real_id_compliant: true
            }
          ],
          bags: []
        }
      },
      {
        name: "Tom Gunderson",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "State Identification Card",
              issuing_state: "Missouri",
              name: { last: "GUNDERSON", first: "TOM" },
              expiration_date: "2027-09-10",
              real_id_compliant: false
            }
          ],
          bags: []
        }
      },
      {
        name: "Aisha Malik",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Passport",
              issuing_country: "USA",
              name: { last: "MALIK", first: "AISHA" },
              expiration_date: "2031-04-22",
              real_id_compliant: true
            }
          ],
          bags: []
        }
      }
    ]
  },

  {
    id: 4,
    mode: "deny",
    day: "Day 4",
    name: "Boarding Pass Required",
    briefing: `New requirement: boarding passes, and denial notices

Travelers must present a boarding pass in addition to
their ID. The name on it must EXACTLY match the name on
the ID. Mismatches, even minor ones, are grounds for denial.

With this many checks, a denial must now say why. Replace
your allow rule with deny rules. Each one adds a message
to the deny set. For example, an expiry check looks like:

  deny contains msg if {
      some doc in input.documents
      doc.expiration_date < input.today
      msg := "ID is expired"
  }

A traveler is admitted only if no deny rule fires. Every
message that fires is shown on their notice.

All earlier rules still apply: a valid photo ID, not
expired, REAL ID compliant (or a Passport).`,
    solution: `package tsa

valid_id_types := {"State Identification Card", "Driver License", "Passport"}

id_docs := [doc |
    some doc in input.documents
    doc.document_type in valid_id_types
]

# A traveler with no valid photo ID, or an expired one, gets a denial notice.
deny contains "No valid government-issued photo ID presented" if count(id_docs) == 0

deny contains msg if {
    some doc in id_docs
    doc.expiration_date < input.today
    msg := sprintf("%s expired on %s", [doc.document_type, doc.expiration_date])
}

# REAL ID compliance (passports always qualify).
deny contains msg if {
    some doc in id_docs
    doc.document_type != "Passport"
    not doc.real_id_compliant
    msg := sprintf("%s is not REAL ID compliant", [doc.document_type])
}

# Day 4: boarding pass required, and the name must match the ID exactly.
boarding_passes := [doc |
    some doc in input.documents
    doc.document_type == "Boarding Pass"
]

deny contains "No boarding pass presented" if count(boarding_passes) == 0

deny contains msg if {
    some id in id_docs
    some bp in boarding_passes
    [bp.passenger_name.last, bp.passenger_name.first] != [id.name.last, id.name.first]
    msg := sprintf("Boarding pass name (%s %s) does not match ID (%s %s)", [
        bp.passenger_name.first, bp.passenger_name.last,
        id.name.first, id.name.last,
    ])
}
`,
    travelers: [
      {
        name: "Luis Vargas",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Driver License",
              issuing_state: "Florida",
              name: { last: "VARGAS", first: "LUIS" },
              expiration_date: "2029-02-28",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "Delta",
              flight_number: "DL447",
              passenger_name: { last: "VARGAS", first: "LUIS" },
              flight_date: "2026-07-21",
              origin: "MIA",
              destination: "LAX"
            }
          ],
          bags: []
        }
      },
      {
        name: "Fiona Carr",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Passport",
              issuing_country: "USA",
              name: { last: "CARR", first: "FIONA" },
              expiration_date: "2028-07-19",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "United",
              flight_number: "UA112",
              passenger_name: { last: "CARR", first: "FIONNA" },
              flight_date: "2026-07-21",
              origin: "ORD",
              destination: "SFO"
            }
          ],
          bags: []
        }
      },
      {
        name: "Raj Patel",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "State Identification Card",
              issuing_state: "Illinois",
              name: { last: "PATEL", first: "RAJ" },
              expiration_date: "2027-12-01",
              real_id_compliant: true
            }
          ],
          bags: []
        }
      }
    ]
  },

  {
    id: 5,
    mode: "deny",
    day: "Day 5",
    name: "Flight Date Verification",
    briefing: `Updated screening protocol

Boarding passes must be for TODAY'S date only.

Travelers presenting passes for future or past
flights must be denied entry — they are at the
wrong checkpoint window.

Today's date: ${GAME_DATE}`,
    solution: `package tsa

valid_id_types := {"State Identification Card", "Driver License", "Passport"}

id_docs := [doc |
    some doc in input.documents
    doc.document_type in valid_id_types
]

# A traveler with no valid photo ID, or an expired one, gets a denial notice.
deny contains "No valid government-issued photo ID presented" if count(id_docs) == 0

deny contains msg if {
    some doc in id_docs
    doc.expiration_date < input.today
    msg := sprintf("%s expired on %s", [doc.document_type, doc.expiration_date])
}

# REAL ID compliance (passports always qualify).
deny contains msg if {
    some doc in id_docs
    doc.document_type != "Passport"
    not doc.real_id_compliant
    msg := sprintf("%s is not REAL ID compliant", [doc.document_type])
}

# Day 4: boarding pass required, and the name must match the ID exactly.
boarding_passes := [doc |
    some doc in input.documents
    doc.document_type == "Boarding Pass"
]

deny contains "No boarding pass presented" if count(boarding_passes) == 0

deny contains msg if {
    some id in id_docs
    some bp in boarding_passes
    [bp.passenger_name.last, bp.passenger_name.first] != [id.name.last, id.name.first]
    msg := sprintf("Boarding pass name (%s %s) does not match ID (%s %s)", [
        bp.passenger_name.first, bp.passenger_name.last,
        id.name.first, id.name.last,
    ])
}

# Day 5: boarding pass must be for today.
deny contains msg if {
    some bp in boarding_passes
    bp.flight_date != input.today
    msg := sprintf("Boarding pass is for %s, not today (%s)", [bp.flight_date, input.today])
}
`,
    travelers: [
      {
        name: "Naomi Torres",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Driver License",
              issuing_state: "Nevada",
              name: { last: "TORRES", first: "NAOMI" },
              expiration_date: "2030-03-14",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "Southwest",
              flight_number: "WN893",
              passenger_name: { last: "TORRES", first: "NAOMI" },
              flight_date: "2026-07-21",
              origin: "LAS",
              destination: "DEN"
            }
          ],
          bags: []
        }
      },
      {
        name: "Karl Fischer",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Passport",
              issuing_country: "USA",
              name: { last: "FISCHER", first: "KARL" },
              expiration_date: "2028-09-05",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "American",
              flight_number: "AA304",
              passenger_name: { last: "FISCHER", first: "KARL" },
              flight_date: "2026-07-22",
              origin: "DFW",
              destination: "BOS"
            }
          ],
          bags: []
        }
      },
      {
        name: "Mei Lin",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "State Identification Card",
              issuing_state: "Washington",
              name: { last: "LIN", first: "MEI" },
              expiration_date: "2026-11-30",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "Alaska",
              flight_number: "AS217",
              passenger_name: { last: "LIN", first: "MEI" },
              flight_date: "2026-07-20",
              origin: "SEA",
              destination: "SAN"
            }
          ],
          bags: []
        }
      }
    ]
  },

  {
    id: 6,
    mode: "deny",
    day: "Day 6",
    name: "Carry-on Limits",
    briefing: `Baggage enforcement now in effect

Each traveler is permitted:
  • 1 carry-on bag (maximum)
  • 1 personal item (maximum)

Bags exceeding these limits must be checked at the
counter. Travelers with excess carry-on bags cannot
proceed through security.

Inspect the bags array carefully.`,
    solution: `package tsa

valid_id_types := {"State Identification Card", "Driver License", "Passport"}

id_docs := [doc |
    some doc in input.documents
    doc.document_type in valid_id_types
]

# A traveler with no valid photo ID, or an expired one, gets a denial notice.
deny contains "No valid government-issued photo ID presented" if count(id_docs) == 0

deny contains msg if {
    some doc in id_docs
    doc.expiration_date < input.today
    msg := sprintf("%s expired on %s", [doc.document_type, doc.expiration_date])
}

# REAL ID compliance (passports always qualify).
deny contains msg if {
    some doc in id_docs
    doc.document_type != "Passport"
    not doc.real_id_compliant
    msg := sprintf("%s is not REAL ID compliant", [doc.document_type])
}

# Day 4: boarding pass required, and the name must match the ID exactly.
boarding_passes := [doc |
    some doc in input.documents
    doc.document_type == "Boarding Pass"
]

deny contains "No boarding pass presented" if count(boarding_passes) == 0

deny contains msg if {
    some id in id_docs
    some bp in boarding_passes
    [bp.passenger_name.last, bp.passenger_name.first] != [id.name.last, id.name.first]
    msg := sprintf("Boarding pass name (%s %s) does not match ID (%s %s)", [
        bp.passenger_name.first, bp.passenger_name.last,
        id.name.first, id.name.last,
    ])
}

# Day 5: boarding pass must be for today.
deny contains msg if {
    some bp in boarding_passes
    bp.flight_date != input.today
    msg := sprintf("Boarding pass is for %s, not today (%s)", [bp.flight_date, input.today])
}

# Day 6: at most 1 carry-on and 1 personal item.
carry_ons := [b | some b in input.bags; b.type == "carry-on"]
personal_items := [b | some b in input.bags; b.type == "personal item"]

deny contains msg if {
    count(carry_ons) > 1
    msg := sprintf("%v carry-on bags presented; the limit is 1", [count(carry_ons)])
}

deny contains msg if {
    count(personal_items) > 1
    msg := sprintf("%v personal items presented; the limit is 1", [count(personal_items)])
}
`,
    travelers: [
      {
        name: "Sam Okafor",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Driver License",
              issuing_state: "Ohio",
              name: { last: "OKAFOR", first: "SAM" },
              expiration_date: "2029-07-04",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "Delta",
              flight_number: "DL889",
              passenger_name: { last: "OKAFOR", first: "SAM" },
              flight_date: "2026-07-21",
              origin: "CLE",
              destination: "ATL"
            }
          ],
          bags: [
            { type: "carry-on", description: "rolling suitcase", contents: [] },
            { type: "personal item", description: "laptop bag", contents: [] }
          ]
        }
      },
      {
        name: "Diane Rousseau",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Passport",
              issuing_country: "USA",
              name: { last: "ROUSSEAU", first: "DIANE" },
              expiration_date: "2027-10-17",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "Delta",
              flight_number: "DL006",
              passenger_name: { last: "ROUSSEAU", first: "DIANE" },
              flight_date: "2026-07-21",
              origin: "JFK",
              destination: "CDG"
            }
          ],
          bags: [
            { type: "carry-on", description: "hard-shell suitcase", contents: [] },
            { type: "carry-on", description: "duffel bag", contents: [] },
            { type: "personal item", description: "purse", contents: [] }
          ]
        }
      },
      {
        name: "Ben Kaur",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "State Identification Card",
              issuing_state: "Minnesota",
              name: { last: "KAUR", first: "BEN" },
              expiration_date: "2028-04-12",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "United",
              flight_number: "UA541",
              passenger_name: { last: "KAUR", first: "BEN" },
              flight_date: "2026-07-21",
              origin: "MSP",
              destination: "ORD"
            }
          ],
          bags: [
            { type: "personal item", description: "backpack", contents: [] }
          ]
        }
      }
    ]
  },

  {
    id: 7,
    mode: "deny",
    day: "Day 7",
    name: "Prohibited Items & Liquid Limits",
    briefing: `Item screening directive

The following are NOT permitted in carry-on bags:

  • Any item marked prohibited: true
    (weapons, sharp objects, etc.)
  • Liquid containers exceeding 3.4 fl oz (100ml)

Inspect the contents array inside each bag.
A single violation is grounds for full denial.`,
    solution: `package tsa

valid_id_types := {"State Identification Card", "Driver License", "Passport"}

id_docs := [doc |
    some doc in input.documents
    doc.document_type in valid_id_types
]

# A traveler with no valid photo ID, or an expired one, gets a denial notice.
deny contains "No valid government-issued photo ID presented" if count(id_docs) == 0

deny contains msg if {
    some doc in id_docs
    doc.expiration_date < input.today
    msg := sprintf("%s expired on %s", [doc.document_type, doc.expiration_date])
}

# REAL ID compliance (passports always qualify).
deny contains msg if {
    some doc in id_docs
    doc.document_type != "Passport"
    not doc.real_id_compliant
    msg := sprintf("%s is not REAL ID compliant", [doc.document_type])
}

# Day 4: boarding pass required, and the name must match the ID exactly.
boarding_passes := [doc |
    some doc in input.documents
    doc.document_type == "Boarding Pass"
]

deny contains "No boarding pass presented" if count(boarding_passes) == 0

deny contains msg if {
    some id in id_docs
    some bp in boarding_passes
    [bp.passenger_name.last, bp.passenger_name.first] != [id.name.last, id.name.first]
    msg := sprintf("Boarding pass name (%s %s) does not match ID (%s %s)", [
        bp.passenger_name.first, bp.passenger_name.last,
        id.name.first, id.name.last,
    ])
}

# Day 5: boarding pass must be for today.
deny contains msg if {
    some bp in boarding_passes
    bp.flight_date != input.today
    msg := sprintf("Boarding pass is for %s, not today (%s)", [bp.flight_date, input.today])
}

# Day 6: at most 1 carry-on and 1 personal item.
carry_ons := [b | some b in input.bags; b.type == "carry-on"]
personal_items := [b | some b in input.bags; b.type == "personal item"]

deny contains msg if {
    count(carry_ons) > 1
    msg := sprintf("%v carry-on bags presented; the limit is 1", [count(carry_ons)])
}

deny contains msg if {
    count(personal_items) > 1
    msg := sprintf("%v personal items presented; the limit is 1", [count(personal_items)])
}

# Day 7: no prohibited items, no liquid container over 3.4 fl oz.
deny contains msg if {
    some bag in input.bags
    some item in bag.contents
    item.prohibited
    msg := sprintf("Prohibited item in %s: %s", [bag.type, item.description])
}

deny contains msg if {
    some bag in input.bags
    some item in bag.contents
    item.item_type == "liquid"
    item.volume_fl_oz > 3.4
    msg := sprintf("%s (%v fl oz) exceeds the 3.4 fl oz limit", [item.description, item.volume_fl_oz])
}
`,
    travelers: [
      {
        name: "Grace Huang",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Driver License",
              issuing_state: "Michigan",
              name: { last: "HUANG", first: "GRACE" },
              expiration_date: "2029-05-20",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "Spirit",
              flight_number: "NK714",
              passenger_name: { last: "HUANG", first: "GRACE" },
              flight_date: "2026-07-21",
              origin: "DTW",
              destination: "MCO"
            }
          ],
          bags: [
            {
              type: "carry-on",
              description: "backpack",
              contents: [
                { item_type: "liquid", description: "hand sanitizer", volume_fl_oz: 2.0, prohibited: false },
                { item_type: "liquid", description: "travel shampoo", volume_fl_oz: 3.0, prohibited: false },
                { item_type: "other", description: "book", prohibited: false }
              ]
            }
          ]
        }
      },
      {
        name: "Ethan Blake",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Passport",
              issuing_country: "USA",
              name: { last: "BLAKE", first: "ETHAN" },
              expiration_date: "2027-02-14",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "JetBlue",
              flight_number: "B6223",
              passenger_name: { last: "BLAKE", first: "ETHAN" },
              flight_date: "2026-07-21",
              origin: "BOS",
              destination: "FLL"
            }
          ],
          bags: [
            {
              type: "carry-on",
              description: "duffel bag",
              contents: [
                { item_type: "liquid", description: "water bottle", volume_fl_oz: 16.9, prohibited: false },
                { item_type: "other", description: "headphones", prohibited: false }
              ]
            }
          ]
        }
      },
      {
        name: "Mia Johansson",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "State Identification Card",
              issuing_state: "Colorado",
              name: { last: "JOHANSSON", first: "MIA" },
              expiration_date: "2028-08-30",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "Frontier",
              flight_number: "F9108",
              passenger_name: { last: "JOHANSSON", first: "MIA" },
              flight_date: "2026-07-21",
              origin: "DEN",
              destination: "PHX"
            }
          ],
          bags: [
            {
              type: "personal item",
              description: "purse",
              contents: [
                { item_type: "other", description: "pocket knife", prohibited: true },
                { item_type: "liquid", description: "perfume", volume_fl_oz: 1.0, prohibited: false }
              ]
            }
          ]
        }
      }
    ]
  },

  {
    id: 8,
    mode: "deny",
    day: "Day 8",
    name: "3-1-1 Liquids Rule",
    briefing: `Full 3-1-1 enforcement active

The complete TSA liquids rule is now in effect:

  3  →  Each container must be 3.4 fl oz or less
  1  →  All containers fit in ONE quart-sized bag
  1  →  One quart bag per traveler

Count ALL liquid containers across ALL bags.
Maximum 10 liquid containers total per traveler.

Exceeding the limit is grounds for denial.`,
    solution: `package tsa

valid_id_types := {"State Identification Card", "Driver License", "Passport"}

id_docs := [doc |
    some doc in input.documents
    doc.document_type in valid_id_types
]

# A traveler with no valid photo ID, or an expired one, gets a denial notice.
deny contains "No valid government-issued photo ID presented" if count(id_docs) == 0

deny contains msg if {
    some doc in id_docs
    doc.expiration_date < input.today
    msg := sprintf("%s expired on %s", [doc.document_type, doc.expiration_date])
}

# REAL ID compliance (passports always qualify).
deny contains msg if {
    some doc in id_docs
    doc.document_type != "Passport"
    not doc.real_id_compliant
    msg := sprintf("%s is not REAL ID compliant", [doc.document_type])
}

# Day 4: boarding pass required, and the name must match the ID exactly.
boarding_passes := [doc |
    some doc in input.documents
    doc.document_type == "Boarding Pass"
]

deny contains "No boarding pass presented" if count(boarding_passes) == 0

deny contains msg if {
    some id in id_docs
    some bp in boarding_passes
    [bp.passenger_name.last, bp.passenger_name.first] != [id.name.last, id.name.first]
    msg := sprintf("Boarding pass name (%s %s) does not match ID (%s %s)", [
        bp.passenger_name.first, bp.passenger_name.last,
        id.name.first, id.name.last,
    ])
}

# Day 5: boarding pass must be for today.
deny contains msg if {
    some bp in boarding_passes
    bp.flight_date != input.today
    msg := sprintf("Boarding pass is for %s, not today (%s)", [bp.flight_date, input.today])
}

# Day 6: at most 1 carry-on and 1 personal item.
carry_ons := [b | some b in input.bags; b.type == "carry-on"]
personal_items := [b | some b in input.bags; b.type == "personal item"]

deny contains msg if {
    count(carry_ons) > 1
    msg := sprintf("%v carry-on bags presented; the limit is 1", [count(carry_ons)])
}

deny contains msg if {
    count(personal_items) > 1
    msg := sprintf("%v personal items presented; the limit is 1", [count(personal_items)])
}

# Day 7: no prohibited items, no liquid container over 3.4 fl oz.
deny contains msg if {
    some bag in input.bags
    some item in bag.contents
    item.prohibited
    msg := sprintf("Prohibited item in %s: %s", [bag.type, item.description])
}

deny contains msg if {
    some bag in input.bags
    some item in bag.contents
    item.item_type == "liquid"
    item.volume_fl_oz > 3.4
    msg := sprintf("%s (%v fl oz) exceeds the 3.4 fl oz limit", [item.description, item.volume_fl_oz])
}

# Day 8: no more than 10 liquid containers in total.
all_liquids := [item |
    some bag in input.bags
    some item in bag.contents
    item.item_type == "liquid"
]

deny contains msg if {
    count(all_liquids) > 10
    msg := sprintf("%v liquid containers presented; the limit is 10", [count(all_liquids)])
}
`,
    travelers: [
      {
        name: "Chloe Bennett",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Driver License",
              issuing_state: "Tennessee",
              name: { last: "BENNETT", first: "CHLOE" },
              expiration_date: "2027-12-25",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "American",
              flight_number: "AA511",
              passenger_name: { last: "BENNETT", first: "CHLOE" },
              flight_date: "2026-07-21",
              origin: "BNA",
              destination: "DFW"
            }
          ],
          bags: [
            {
              type: "carry-on",
              description: "roller bag",
              contents: [
                { item_type: "liquid", description: "shampoo", volume_fl_oz: 3.0, prohibited: false },
                { item_type: "liquid", description: "conditioner", volume_fl_oz: 3.0, prohibited: false },
                { item_type: "liquid", description: "face wash", volume_fl_oz: 2.5, prohibited: false },
                { item_type: "other", description: "laptop", prohibited: false }
              ]
            }
          ]
        }
      },
      {
        name: "Victor Reyes",
        shouldPass: false,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "Passport",
              issuing_country: "USA",
              name: { last: "REYES", first: "VICTOR" },
              expiration_date: "2029-03-08",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "Delta",
              flight_number: "DL226",
              passenger_name: { last: "REYES", first: "VICTOR" },
              flight_date: "2026-07-21",
              origin: "LAX",
              destination: "JFK"
            }
          ],
          bags: [
            {
              type: "carry-on",
              description: "backpack",
              contents: [
                { item_type: "liquid", description: "shampoo", volume_fl_oz: 3.4, prohibited: false },
                { item_type: "liquid", description: "conditioner", volume_fl_oz: 3.4, prohibited: false },
                { item_type: "liquid", description: "body wash", volume_fl_oz: 3.4, prohibited: false },
                { item_type: "liquid", description: "face wash", volume_fl_oz: 3.0, prohibited: false },
                { item_type: "liquid", description: "toner", volume_fl_oz: 2.5, prohibited: false },
                { item_type: "liquid", description: "serum", volume_fl_oz: 1.0, prohibited: false },
                { item_type: "liquid", description: "sunscreen", volume_fl_oz: 3.0, prohibited: false },
                { item_type: "liquid", description: "hand lotion", volume_fl_oz: 3.0, prohibited: false },
                { item_type: "liquid", description: "lip gloss", volume_fl_oz: 0.5, prohibited: false },
                { item_type: "liquid", description: "contact solution", volume_fl_oz: 2.0, prohibited: false },
                { item_type: "liquid", description: "eye drops", volume_fl_oz: 0.5, prohibited: false }
              ]
            }
          ]
        }
      },
      {
        name: "Yuki Tanaka",
        shouldPass: true,
        input: {
          today: GAME_DATE,
          documents: [
            {
              document_type: "State Identification Card",
              issuing_state: "Oregon",
              name: { last: "TANAKA", first: "YUKI" },
              expiration_date: "2028-06-18",
              real_id_compliant: true
            },
            {
              document_type: "Boarding Pass",
              airline: "Alaska",
              flight_number: "AS402",
              passenger_name: { last: "TANAKA", first: "YUKI" },
              flight_date: "2026-07-21",
              origin: "PDX",
              destination: "HNL"
            }
          ],
          bags: [
            {
              type: "carry-on",
              description: "suitcase",
              contents: [
                { item_type: "liquid", description: "sunscreen", volume_fl_oz: 3.0, prohibited: false },
                { item_type: "liquid", description: "insect repellent", volume_fl_oz: 2.0, prohibited: false },
                { item_type: "other", description: "camera", prohibited: false }
              ]
            }
          ]
        }
      }
    ]
  }
];
