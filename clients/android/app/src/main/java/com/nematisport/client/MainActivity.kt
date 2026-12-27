package com.nematisport.client

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { MaterialTheme { ServerConnectionScreen() } }
    }
}

@Composable
private fun ServerConnectionScreen() {
    var endpoint by remember { mutableStateOf("https://") }
    var status by remember { mutableStateOf("آدرس سرور را وارد کنید.") }
    var checking by remember { mutableStateOf(false) }
    val client = remember {
        OkHttpClient.Builder()
            .connectTimeout(8, TimeUnit.SECONDS)
            .readTimeout(8, TimeUnit.SECONDS)
            .callTimeout(12, TimeUnit.SECONDS)
            .build()
    }

    Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier.fillMaxSize().padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text("Nematisport", style = MaterialTheme.typography.headlineMedium)
            Text("اتصال امن به سرور")
            OutlinedTextField(
                value = endpoint,
                onValueChange = { endpoint = it },
                modifier = Modifier.fillMaxWidth(),
                label = { Text("آدرس سرور") },
                singleLine = true
            )
            Button(
                onClick = {
                    val base = ServerEndpoint.normalize(endpoint)
                    if (base == null) {
                        status = "آدرس نامعتبر است؛ HTTPS الزامی است."
                    } else {
                        checking = true
                        status = "در حال بررسی اتصال..."
                        // Network operation runs off the UI thread.
                        kotlinx.coroutines.GlobalScope.launchSafely {
                            val result = withContext(Dispatchers.IO) {
                                runCatching {
                                    val request = Request.Builder().url("$base/api/health").get().build()
                                    client.newCall(request).execute().use { response ->
                                        if (!response.isSuccessful) error("HTTP ${response.code}")
                                        val payload = JSONObject(response.body?.string().orEmpty())
                                        if (payload.optString("status") != "ok") error("Server not ready")
                                        "اتصال برقرار است؛ سرویس آماده پاسخ‌گویی است."
                                    }
                                }.getOrElse { "اتصال ناموفق: ${it.message ?: "خطای شبکه"}" }
                            }
                            status = result
                            checking = false
                        }
                    }
                },
                enabled = !checking
            ) { Text(if (checking) "در حال بررسی..." else "بررسی اتصال") }
            Text(status, style = MaterialTheme.typography.bodyMedium)
            Text(
                "نسخه اولیه: بررسی سلامت سرور. ورود حساب و عملیات سفارش پس از تکمیل API احراز هویت کلاینت فعال می‌شود.",
                style = MaterialTheme.typography.bodySmall
            )
        }
    }
}

private fun kotlinx.coroutines.CoroutineScope.launchSafely(block: suspend () -> Unit) {
    launch(block = block)
}
