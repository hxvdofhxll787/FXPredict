from channels.generic.websocket import AsyncJsonWebsocketConsumer
import json

class CurrencyConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        # Подключаем клиента к группе 'currency_group'
        await self.channel_layer.group_add("currency_group", self.channel_name)
        await self.accept()
        print(f"WebSocket connected: {self.channel_name}")

    async def disconnect(self, close_code):
        # Отключаем клиента от группы
        await self.channel_layer.group_discard("currency_group", self.channel_name)
        print(f"WebSocket disconnected: {self.channel_name}, code: {close_code}")

    async def receive(self, text_data):
        # Обработка сообщений от клиента (не требуется для текущей задачи, но оставим для полноты)
        try:
            data = json.loads(text_data)
            print(f"Received from client: {data}")
        except json.JSONDecodeError as e:
            print(f"Error decoding client message: {e}")

    async def candle_update(self, event):
        # Обработка сообщения 'candle_update' от channel_layer
        message = event["message"]
        print(f"Sending candle_update: {message}")
        await self.send_json({
            "type": "candle_update",
            "message": message
        })

    async def ping(self, event):
        # Обработка пингов (если используются)
        print("Received ping")
        await self.send_json({"type": "ping"})