CREATE TABLE liens (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code varchar(12) NOT NULL,
    url_originale text NOT NULL,
    cree_le timestamptz NOT NULL DEFAULT now(),
    expire_le timestamptz,
    supprime_le timestamptz,
    CONSTRAINT liens_code_unique UNIQUE (code),
    CONSTRAINT liens_code_format CHECK (code ~ '^[0-9a-z]{4,12}$'),
    CONSTRAINT liens_code_reserve CHECK (code NOT IN ('liens', 'sante', 'docs', 'api')),
    CONSTRAINT liens_url_longueur CHECK (char_length(url_originale) BETWEEN 1 AND 2048),
    CONSTRAINT liens_url_scheme CHECK (url_originale ~* '^https?://'),
    CONSTRAINT liens_url_sans_identifiants CHECK (url_originale !~* '^[a-z]+://[^/?#]*@'),
    CONSTRAINT liens_expire_apres_creation CHECK (expire_le IS NULL OR expire_le > cree_le)
);

CREATE INDEX liens_liste_idx ON liens (cree_le DESC, id DESC);

CREATE TABLE clics (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    lien_id uuid NOT NULL REFERENCES liens (id) ON DELETE CASCADE,
    clique_le timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX clics_lien_date_idx ON clics (lien_id, clique_le DESC);
CREATE INDEX clics_purge_idx ON clics (clique_le);
