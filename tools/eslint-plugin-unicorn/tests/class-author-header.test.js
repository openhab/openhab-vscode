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

const { RuleTester } = require('eslint')
const rule = require('../rules/class-author-header')

const ruleTester = new RuleTester({
    parser: require.resolve('@typescript-eslint/parser'),
    parserOptions: { ecmaVersion: 2015, sourceType: 'module' },
})

ruleTester.run('class-author-header', rule, {
    valid: [
        '/** A class.\n * @author Example - Initial contribution\n */\nclass Example {}',
        '/** An interface.\n * @author Example - Initial contribution (#49)\n */\ninterface Example {}',
        '/** A class.\n * @author Example - Initial contribution\n * @author Other - Follow-up change\n */\nclass Example {}',
    ],
    invalid: [
        {
            code: 'class Example {}',
            errors: [
                {
                    message:
                        'Add a JSDoc header before the class or interface with its first @author entry marked "Initial contribution".',
                },
            ],
        },
        {
            code: '/** A class without an author. */\nclass Example {}',
            errors: [
                {
                    message:
                        'Add a JSDoc header before the class or interface with its first @author entry marked "Initial contribution".',
                },
            ],
        },
        {
            code: '/** A class.\n * @author Example\n */\nclass Example {}',
            errors: [
                {
                    message:
                        'Add a JSDoc header before the class or interface with its first @author entry marked "Initial contribution".',
                },
            ],
        },
        {
            code: 'interface Example {}',
            errors: [
                {
                    message:
                        'Add a JSDoc header before the class or interface with its first @author entry marked "Initial contribution".',
                },
            ],
        },
        {
            code: '/** An interface without an author. */\ninterface Example {}',
            errors: [
                {
                    message:
                        'Add a JSDoc header before the class or interface with its first @author entry marked "Initial contribution".',
                },
            ],
        },
        {
            code: '/** A class.\n * @author Example - Follow-up change\n * @author Other - Initial contribution\n */\nclass Example {}',
            errors: [
                {
                    message:
                        'Add a JSDoc header before the class or interface with its first @author entry marked "Initial contribution".',
                },
            ],
        },
    ],
})

const fileHeaderRule = require('../rules/file-license-header')

ruleTester.run('file-license-header', fileHeaderRule, {
    valid: [
        '/*\n * Copyright (c) 2010-2026 Contributors to the openHAB project\n * See the NOTICE file(s) distributed with this work.\n * Eclipse Public License 2.0\n * SPDX-License-Identifier: EPL-2.0\n */\nclass Example {}',
    ],
    invalid: [
        {
            code: 'class Example {}',
            errors: [{ message: 'Add the openHAB EPL-2.0 copyright, NOTICE, license, and SPDX file header.' }],
        },
        {
            code: '/* SPDX-License-Identifier: EPL-2.0 */\nclass Example {}',
            errors: [{ message: 'Add the openHAB EPL-2.0 copyright, NOTICE, license, and SPDX file header.' }],
        },
    ],
})
