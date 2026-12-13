import React, { createContext, FunctionComponent, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react'
import { OutgoingMessageDescriptor, SavedSessionsDescriptor, SessionsDescriptor } from '@app/types'
import { sendRuntimeMessage } from '@app/utils/sendRuntimeMessage'
import { useEvent } from '@app/hooks/useEvent'
import { assertNeverSilent } from '@app/utils/assertNever'
import { DEFAULT_SETTINGS, readSettings, Settings, SETTINGS_STORAGE_KEY } from '@app/settings'

export type Data = {
  sessions: SessionsDescriptor
  storedSessions: SavedSessionsDescriptor
  br: typeof browser
}

type DataUpdateContext = {
  updateStoredSessions: (updater: (data: SavedSessionsDescriptor) => SavedSessionsDescriptor) => void
  updateSettings: (changes: Partial<Settings>) => void
}

const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS)

const DataContext = createContext<Data>({
  sessions: {
    windows: [],
    tabs: [],
  },
  storedSessions: {
    windows: [],
    tabs: [],
  },
  br: browser,
})

const DataUpdateProviderContext = createContext<DataUpdateContext>({
  updateStoredSessions: () => {},
  updateSettings: () => {},
})

export const DataProvider: FunctionComponent<PropsWithChildren<{ br: typeof browser }>> = ({ br, children }) => {
  const [data, setData] = useState<Data>({
    sessions: {
      windows: [],
      tabs: [],
    },
    storedSessions: {
      windows: [],
      tabs: [],
    },
    br: browser,
  })

  const updateStoredSessions = useEvent<DataUpdateContext['updateStoredSessions']>(updater => {
    setData(prev => {
      const newData = {
        ...prev,
        storedSessions: updater(prev.storedSessions),
      }
      sendRuntimeMessage(br, { type: 'updateStoredData', storedData: newData.storedSessions })
      return newData
    })
  })

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)

  const updateSettings = useEvent<DataUpdateContext['updateSettings']>(changes => {
    const next = { ...settings, ...changes }
    setSettings(next)
    br.storage.sync.set({ [SETTINGS_STORAGE_KEY]: next }).catch(e => console.error('[tabsaver] Cannot save settings', e))
  })

  const updateContext = useMemo<DataUpdateContext>(
    () => ({
      updateStoredSessions,
      updateSettings,
    }),
    [updateStoredSessions, updateSettings]
  )

  // Other pages change settings too, like the options page while the panel is open
  useEffect(() => {
    let current = true
    br.storage.sync
      .get(SETTINGS_STORAGE_KEY)
      .then(stored => current && setSettings(readSettings(stored[SETTINGS_STORAGE_KEY])))
      .catch(e => console.error('[tabsaver] Cannot read settings', e))

    const handler = (changes: Record<string, browser.storage.StorageChange>, area: string) => {
      if (area !== 'sync' || !(SETTINGS_STORAGE_KEY in changes)) return
      setSettings(readSettings(changes[SETTINGS_STORAGE_KEY].newValue))
    }
    br.storage.onChanged.addListener(handler)

    return () => {
      current = false
      br.storage.onChanged.removeListener(handler)
    }
  }, [br])

  useEffect(() => {
    const handler = (message: OutgoingMessageDescriptor) => {
      console.info('[tabsaver] [App] Incoming message', message)
      switch (message.type) {
        case 'update':
          setData({
            sessions: message.data,
            storedSessions: message.storedData,
            br: browser,
          })
          break
        case 'error':
          break
        default:
          assertNeverSilent(message)
      }
    }

    browser.runtime.onMessage.addListener(handler)

    sendRuntimeMessage(br, { type: 'getData' })

    return () => {
      browser.runtime.onMessage.removeListener(handler)
    }
  }, [br])

  return (
    <DataContext.Provider value={data}>
      <SettingsContext.Provider value={settings}>
        <DataUpdateProviderContext.Provider value={updateContext}>{children}</DataUpdateProviderContext.Provider>
      </SettingsContext.Provider>
    </DataContext.Provider>
  )
}

export const useSessions = () => {
  return useContext(DataContext).sessions
}

export const useStoredSessions = () => {
  return useContext(DataContext).storedSessions
}

export const useDataUpdate = () => {
  return useContext(DataUpdateProviderContext)
}

export const useSettings = () => {
  return useContext(SettingsContext)
}

export const useBrowser = () => {
  return useContext(DataContext).br
}
