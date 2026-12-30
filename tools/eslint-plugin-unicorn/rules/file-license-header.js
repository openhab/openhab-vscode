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

module.exports = {
    meta: {
        type: 'problem',
        docs: {
            description: 'require the openHAB EPL-2.0 file header',
        },
        schema: [],
    },
    create(context) {
        return {
            Program(node) {
                const sourceCode = context.getSourceCode()
                const firstComment = sourceCode.getAllComments()[0]
                const validHeader =
                    firstComment &&
                    firstComment.range[0] === 0 &&
                    /Copyright \(c\) \d{4}(?:-\d{4})? Contributors to the openHAB project/.test(firstComment.value) &&
                    /NOTICE file\(s\)/.test(firstComment.value) &&
                    /Eclipse Public License 2\.0/.test(firstComment.value) &&
                    /SPDX-License-Identifier: EPL-2\.0/.test(firstComment.value)

                if (validHeader) {
                    return
                }

                context.report({
                    node,
                    message: 'Add the openHAB EPL-2.0 copyright, NOTICE, license, and SPDX file header.',
                })
            },
        }
    },
}
