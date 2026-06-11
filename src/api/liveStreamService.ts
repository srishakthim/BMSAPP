import EventSource from 'react-native-sse';
import API_URLS from './config';

const API_BASE = API_URLS.BASE_URL;

class LiveStreamService {
  private eventSource: EventSource | null = null;

  connect(
    onData: (data: any) => void,
    onError?: (err: any) => void,
  ) {
    try {
      this.disconnect();

      const url = `${API_BASE}/live/stream`;

      console.log('SSE URL =>', url);

      this.eventSource = new EventSource(url);

      this.eventSource.addEventListener('open', () => {
        console.log('SSE Connected');
      });

      this.eventSource.addEventListener('message', event => {
        try {
          console.log('SSE RAW EVENT =>', event);

          const rawData =
            typeof event?.data === 'string'
              ? event.data
              : JSON.stringify(event?.data || {});

          const raw = JSON.parse(rawData);

          onData({
            time: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            soc: Number(raw?.soc ?? 0),
            alerts: Array.isArray(raw?.alerts) ? raw.alerts : [],
          });
        } catch (err) {
          console.log('SSE Parse Error =>', err);
        }
      });

      this.eventSource.addEventListener('error', event => {
        console.log('SSE Error =>', event);

        if (onError) {
          onError(event);
        }
      });
    } catch (err) {
      console.log('SSE Connect Error =>', err);

      if (onError) {
        onError(err);
      }
    }
  }

  disconnect() {
    try {
      if (this.eventSource) {
        this.eventSource.close();
        this.eventSource = null;
      }
    } catch (err) {
      console.log('SSE Disconnect Error =>', err);
    }
  }
}

export const liveStreamService = new LiveStreamService();