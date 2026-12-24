<?php
# Static LocalSettings for the local Docker BM Ethics wiki.
# Environment-specific values are read at runtime so the image can be reused.

if ( !defined( 'MEDIAWIKI' ) ) {
	exit;
}

$wgSitename = getenv( 'SMW_SITE_NAME' ) ?: 'DMP Ethics Wiki';
$wgMetaNamespace = 'DMP_Ethics';
$wgServer = getenv( 'SMW_SERVER' ) ?: 'http://localhost:8080';
$wgScriptPath = '/smw';
$wgResourceBasePath = $wgScriptPath;
$wgUsePathInfo = true;
$wgEnableUploads = true;
$wgEmergencyContact = 'admin@localhost';
$wgPasswordSender = 'admin@localhost';

# Reproducible local-development keys. Override these in real deployments.
$wgSecretKey = getenv( 'SMW_SECRET_KEY' ) ?: '6c6f63616c2d6465762d736d772d7365637265742d6b65792d3030303031';
$wgUpgradeKey = getenv( 'SMW_UPGRADE_KEY' ) ?: 'localdev';

$wgDBtype = 'mysql';
$wgDBserver = getenv( 'SMW_DB_HOST' ) ?: 'smw-db';
$wgDBname = getenv( 'SMW_DB_NAME' ) ?: 'smw';
$wgDBuser = getenv( 'SMW_DB_USER' ) ?: 'smw';
$wgDBpassword = getenv( 'SMW_DB_PASSWORD' ) ?: 'smw';
$wgDBport = (int)( getenv( 'SMW_DB_PORT' ) ?: 3306 );
$wgDBprefix = '';

$wgGroupPermissions['*']['createaccount'] = false;
$wgGroupPermissions['*']['edit'] = false;

wfLoadExtension( 'SemanticMediaWiki' );
