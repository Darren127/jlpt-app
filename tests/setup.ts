import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { tapGuard } from '../src/ui/components/Bits'

// 连点保护会挡住测试里飞快的点击；专门的测试会再打开它
tapGuard.ms = 0
afterEach(cleanup)
