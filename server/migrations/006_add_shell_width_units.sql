ALTER TABLE settings
ADD COLUMN shell_width_desktop_unit TEXT NOT NULL DEFAULT 'px'
CHECK (shell_width_desktop_unit IN ('%', 'px'));

ALTER TABLE settings
ADD COLUMN shell_width_tablet_unit TEXT NOT NULL DEFAULT '%'
CHECK (shell_width_tablet_unit IN ('%', 'px'));

ALTER TABLE settings
ADD COLUMN shell_width_mobile_unit TEXT NOT NULL DEFAULT '%'
CHECK (shell_width_mobile_unit IN ('%', 'px'));

UPDATE settings
SET shell_width_desktop_unit = '%'
WHERE shell_width_desktop <= 100;
