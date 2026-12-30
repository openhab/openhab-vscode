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
'use strict'

/**
 * WIP this does not do anything yet
 * @param textDocument
 * @param settings
 * @author Samuel Brucksch
 */
const validateTextDocument = (textDocument, settings) => {
    // TODO think about reasonable validations
    let diagnostics = []
    // Send the computed diagnostics to VSCode.
    return { uri: textDocument.uri, diagnostics }
}

module.exports = {
    validateTextDocument,
}
