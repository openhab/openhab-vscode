/**
 * ConfigManager token validation — HTTP status handling only.
 *
 * We test the fetch call behavior inside ConfigManager's onDidChangeConfiguration
 * handler by mocking fetch at the module level and directly invoking the handler
 * via the attachConfigChangeWatcher method.
 *
 * @author Patrik Gfeller - Initial contribution
 */

import fetchMock from 'jest-fetch-mock'
fetchMock.enableMocks()

jest.mock('../src/WebViews/PreviewPanel', () => ({
    PreviewPanel: { createOrShow: jest.fn() }
}))

// Provide a minimal utils mock so ConfigManager can import it
jest.mock('../src/Utils/Utils', () => ({
    getHost: jest.fn(() => 'http://localhost:8080'),
    appendToOutput: jest.fn(),
    handleRequestError: jest.fn(() => Promise.resolve()),
    getOutputChannel: jest.fn(() => ({ show: jest.fn() })),
}))

import { window, workspace } from 'vscode'
import { ConfigManager } from '../src/Utils/ConfigManager'

function makeConfigEvent(key: string) {
    return { affectsConfiguration: (k: string) => k === key }
}

let capturedHandler: ((e: any) => void) | undefined

beforeEach(() => {
    fetchMock.resetMocks()
    jest.clearAllMocks()
        // ConfigManager is a singleton — reset the private instance between tests
        ; (ConfigManager as any).instance = undefined
    capturedHandler = undefined

    // Default workspace.getConfiguration mock: returns a token so tokenAuthAvailable() = true
    const mockConfig = {
        get: jest.fn((key: string, def?: any) => {
            if (key === 'connection.authToken') return 'oh.mytoken.abc'
            if (key === 'connection.host') return 'localhost'
            if (key === 'connection.port') return 8080
            return def !== undefined ? def : null
        }),
        has: jest.fn(() => true),
        update: jest.fn(),
        // Mock inspect to return different values for testing
        inspect: jest.fn((key: string) => {
            // Return workspaceValue only when key is a deprecated parameter
            const deprecatedParams = ['host', 'port', 'username', 'password']
            if (deprecatedParams.includes(key)) {
                // Simulate explicitly set workspace value for some params, global for others
                return key === 'host' || key === 'port'
                    ? { globalValue: undefined, workspaceValue: 'explicit-value' }
                    : { globalValue: undefined, workspaceValue: undefined }
            }
            return { globalValue: undefined, workspaceValue: undefined }
        }),
    }
        ; (workspace.getConfiguration as jest.Mock).mockReturnValue(mockConfig)

        // Capture the handler that attachConfigChangeWatcher registers
        ; (workspace.onDidChangeConfiguration as jest.Mock).mockImplementation((handler: any) => {
            capturedHandler = handler
            return { dispose: jest.fn() }
        })
})

describe('ConfigManager token validation (HTTP status handling)', () => {
    test('logs success message when HTTP 200', () => {
        fetchMock.mockResponseOnce(JSON.stringify([]), { status: 200 })

        const { appendToOutput } = require('../src/Utils/Utils')
        ConfigManager.attachConfigChangeWatcher({ subscriptions: { push: jest.fn() } })
        expect(capturedHandler).toBeDefined()

        return Promise.resolve()
            .then(() => capturedHandler!(makeConfigEvent('openhab.connection.authToken')))
            .then(() => new Promise(r => setImmediate(r)))
            .then(() => {
                expect(appendToOutput).toHaveBeenCalledWith(expect.stringContaining('validated successfully'))
            })
    })

    test('calls handleConfigError on HTTP 401', () => {
        fetchMock.mockResponseOnce('Unauthorized', { status: 401 })

        const showError = window.showErrorMessage as jest.Mock
        showError.mockResolvedValue(undefined)

        ConfigManager.attachConfigChangeWatcher({ subscriptions: { push: jest.fn() } })
        return Promise.resolve()
            .then(() => capturedHandler!(makeConfigEvent('openhab.connection.authToken')))
            .then(() => new Promise(r => setImmediate(r)))
            .then(() => {
                expect(showError).toHaveBeenCalledWith(
                    expect.stringContaining('config validation'),
                    expect.any(String)
                )
            })
    })

    test('calls handleRequestError on non-401 HTTP error', () => {
        fetchMock.mockResponseOnce('Internal Server Error', { status: 500 })

        const { handleRequestError } = require('../src/Utils/Utils')

        ConfigManager.attachConfigChangeWatcher({ subscriptions: { push: jest.fn() } })
        return Promise.resolve()
            .then(() => capturedHandler!(makeConfigEvent('openhab.connection.authToken')))
            .then(() => new Promise(r => setImmediate(r)))
            .then(() => {
                expect(handleRequestError).toHaveBeenCalledTimes(1)
            })
    })
})

describe('ConfigManager hasDeprecatedParameters', () => {
    test('returns false when no deprecated parameters are set', () => {
        // Mock inspect to return no workspace values
        ; (ConfigManager as any).instance = undefined

        const mockConfig = {
            get: jest.fn((key: string, def?: any) => def ?? null),
            has: jest.fn(() => true),
            inspect: jest.fn(() => ({ globalValue: undefined, workspaceValue: undefined })),
        }
        ; (workspace.getConfiguration as jest.Mock).mockReturnValue(mockConfig)

        const manager = new ConfigManager()
        const result = manager['hasDeprecatedParameters']()

        expect(result).toBe(false)
    })

    test('returns array of deprecated parameters when explicitly set at workspace level', () => {
        ; (ConfigManager as any).instance = undefined

        const mockConfig = {
            get: jest.fn((key: string, def?: any) => def ?? null),
            has: jest.fn(() => true),
            // Return workspaceValue for host and port, undefined for others
            inspect: jest.fn((key: string) => {
                const deprecatedParams = ['host', 'port', 'username', 'password']
                if (deprecatedParams.includes(key)) {
                    return key === 'host' || key === 'port'
                        ? { globalValue: undefined, workspaceValue: 'explicit-value' }
                        : { globalValue: undefined, workspaceValue: undefined }
                }
                return { globalValue: undefined, workspaceValue: undefined }
            }),
        }
        ; (workspace.getConfiguration as jest.Mock).mockReturnValue(mockConfig)

        const manager = new ConfigManager()
        const result = manager['hasDeprecatedParameters']()

        expect(result).toEqual(['host', 'port'])
    })

    test('ignores deprecated parameters set only at global level', () => {
        ; (ConfigManager as any).instance = undefined

        const mockConfig = {
            get: jest.fn((key: string, def?: any) => def ?? null),
            has: jest.fn(() => true),
            // Simulate global value only (no workspaceValue)
            inspect: jest.fn(() => ({ globalValue: 'global-value', workspaceValue: undefined })),
        }
        ; (workspace.getConfiguration as jest.Mock).mockReturnValue(mockConfig)

        const manager = new ConfigManager()
        const result = manager['hasDeprecatedParameters']()

        expect(result).toBe(false)
    })

    test('ignores deprecated parameters not present in config', () => {
        ; (ConfigManager as any).instance = undefined

        const mockConfig = {
            get: jest.fn((key: string, def?: any) => def ?? null),
            has: jest.fn(() => false), // Parameter not present
            inspect: jest.fn(() => ({ globalValue: undefined, workspaceValue: undefined })),
        }
        ; (workspace.getConfiguration as jest.Mock).mockReturnValue(mockConfig)

        const manager = new ConfigManager()
        const result = manager['hasDeprecatedParameters']()

        expect(result).toBe(false)
    })
})
