import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// testing-library only unmounts rendered trees by itself when test globals are enabled
afterEach(() => cleanup())
