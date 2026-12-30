/*
 * Copyright (c) 2010-2026 Contributors to the openHAB project
 *
 * See the NOTICE file(s) distributed with this work for additional information.
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * http://www.eclipse.org/legal/epl-2.0
 *
 * SPDX-License-Identifier: EPL-2.0
 */
/**
 * Collection of the currently available configuration parameters
 */
export const OH_CONFIG_PARAMETERS = {
    connection : {
        host : 'connection.host',
        port : 'connection.port',
        authToken : 'connection.authToken',
        basicAuth : {
            username : 'connection.basicAuth.username',
            password : 'connection.basicAuth.password',
        }
    },
    languageserver : {
        remoteEnabled : 'languageserver.remoteEnabled',
        remotePort : 'languageserver.remotePort',
    },
    itemCasing : 'itemCasing',
    consoleCommand : 'consoleCommand',
    useRestApi : 'useRestApi',
}

/**
 * Collection of deprecated configuration parameters
 */
export const OH_CONFIG_DEPRECATED = {
    host : 'host',
    port : 'port',
    username : 'username',
    password : 'password',
    remoteLspEnabled : 'remoteLspEnabled',
    remoteLspPort : 'remoteLspPort',
    karafCommand : 'karafCommand',
    sitemapPreviewUI : 'sitemapPreviewUI',
}

/**
 * Collection of reusable message strings
 */
export const OH_MESSAGESTRINGS = {
    moreInfo : `More information may be found int the openHAB Extension output!`,
    errors : {
        configValidation : `Error during config validation`,
    },
}

export const OH_GLOBALSTATE_KEYS = {
    extensionVersion : 'openhab_version'
}
