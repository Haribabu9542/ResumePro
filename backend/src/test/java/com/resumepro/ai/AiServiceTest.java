package com.resumepro.ai;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AiServiceTest {

    @Test
    void backoffDelayClampsRetryAfterAndCapsExponentialDelay() {
        assertEquals(500L, AiService.backoffDelayMillis(null, 1));
        assertEquals(1_000L, AiService.backoffDelayMillis(-1, 2));
        assertEquals(30_000L, AiService.backoffDelayMillis(31, 1));
        assertEquals(8_000L, AiService.backoffDelayMillis(null, 99));
    }

    @Test
    void interruptedBackoffStopsRetriesAndPreservesInterruptStatus() {
        AiService service = new AiService(null, null, null, null);
        Thread.currentThread().interrupt();

        try {
            assertFalse(service.backoff(null, 1));
            assertTrue(Thread.currentThread().isInterrupted());
        } finally {
            Thread.interrupted();
        }
    }
}
