package com.nematisport.client

import java.net.URI

object ServerEndpoint {
    fun normalize(input: String): String? {
        val raw = input.trim().trimEnd('/')
        if (raw.isEmpty() || raw.any(Char::isWhitespace)) return null
        return try {
            val uri = URI(raw)
            val host = uri.host ?: return null
            val local = host == "localhost" || host == "127.0.0.1" || host == "::1"
            if (uri.scheme != "https" && !(uri.scheme == "http" && local)) return null
            if (uri.rawUserInfo != null || uri.query != null || uri.fragment != null) return null
            if (uri.path.isNotEmpty() && uri.path != "/") return null
            uri.scheme + "://" + uri.rawAuthority
        } catch (_: IllegalArgumentException) {
            null
        }
    }
}
