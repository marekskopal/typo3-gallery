#
# Table structure for table 'tx_msgallery_domain_model_album'
#
# All other columns (system fields, title, description, images) are generated from TCA.
#
CREATE TABLE tx_msgallery_domain_model_album (
	slug varchar(2048) DEFAULT '' NOT NULL,

	KEY slug (slug(127))
);
