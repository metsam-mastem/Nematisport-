package com.nematisport.client

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ServerEndpointTest {
    @Test fun normalizesHttpsEndpoint() {
        assertEquals("https://shop.example.com", ServerEndpoint.normalize(" https://shop.example.com/ "))
    }

    @Test fun permitsHttpOnlyForLoopbackDevelopment() {
        assertEquals("http://localhost:3000", ServerEndpoint.normalize("http://localhost:3000"))
        assertNull(ServerEndpoint.normalize("http://shop.example.com"))
    }

    @Test fun rejectsCredentialsPathsQueriesAndFragments() {
        assertNull(ServerEndpoint.normalize("https://user:pass@example.com"))
        assertNull(ServerEndpoint.normalize("https://example.com/api"))
        assertNull(ServerEndpoint.normalize("https://example.com?x=1"))
        assertNull(ServerEndpoint.normalize("https://example.com#fragment"))
    }
}
