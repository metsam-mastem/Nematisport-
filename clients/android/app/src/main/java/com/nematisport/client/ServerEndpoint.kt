package com.nematisport.client

import java.net.URI

object ServerEndpoint {
    fun normalize(input: String): String? {
        val raw = input.trim().trimEnd('/')
        if (raw.isEmpty() || raw.any(Char::isWhitespace)) return null
        return try {
            val uri = URI(raw)
            val host = uri.host ?: return null
            if (uri.scheme != "https") return null
            if (uri.rawUserInfo != null || uri.query != null || uri.fragment != null) return null
            if (uri.path.isNotEmpty() && uri.path != "/") return null
            uri.scheme + "://" + uri.rawAuthority
        } catch (_: IllegalArgumentException) {
            null
        }
    }
}
