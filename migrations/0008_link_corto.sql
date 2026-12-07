-- README (ronda 161): links cortos de las invitaciones (amoinvitar.com/<link>): se buscan solo por el link
CREATE INDEX IF NOT EXISTS eventos_slug ON eventos (slug);
