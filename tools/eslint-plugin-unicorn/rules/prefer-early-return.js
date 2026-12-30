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

const isFunctionLike = (node) => {
    return ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)
}

module.exports = {
    meta: {
        type: 'suggestion',
        docs: {
            description: 'Prefer guard clauses over wrapping an entire function body in a single if statement',
        },
        schema: [],
        messages: {
            preferEarlyReturn:
                'Prefer an early return (guard clause) instead of wrapping the entire function body in an if statement.',
        },
    },
    create(context) {
        return {
            IfStatement(node) {
                if (node.alternate) {
                    return
                }

                const parent = node.parent
                if (!parent || parent.type !== 'BlockStatement' || parent.body.length !== 1) {
                    return
                }

                const functionNode = parent.parent
                if (!functionNode || !isFunctionLike(functionNode)) {
                    return
                }

                context.report({
                    node,
                    messageId: 'preferEarlyReturn',
                })
            },
        }
    },
}
