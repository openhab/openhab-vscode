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
      description: 'require an author entry in class and interface JSDoc headers'
    },
    schema: []
  },
  create (context) {
    return {
      'ClassDeclaration, TSInterfaceDeclaration' (node) {
        const sourceCode = context.getSourceCode()
        const declaration = ['ExportDefaultDeclaration', 'ExportNamedDeclaration'].includes(node.parent.type)
          ? node.parent
          : node
        const comment = sourceCode.getJSDocComment(declaration) || sourceCode.getCommentsBefore(declaration).pop()
        const declarationPrefix = comment && sourceCode.text.slice(comment.range[1], declaration.range[0])
        const isAdjacent = comment && /^\s*$/.test(declarationPrefix)
        const hasAuthor = comment && comment.type === 'Block' &&
          comment.value.startsWith('*') &&
          /^\s*\*?\s*@author\s+.+\s-\s+\S.*$/m.test(comment.value)

        if (isAdjacent && hasAuthor) {
          return
        }

        context.report({
          node,
          message: 'Add a JSDoc header with an @author Name - contribution entry before the class or interface.'
        })
      }
    }
  }
}
