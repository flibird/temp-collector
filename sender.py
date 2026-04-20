#!/usr/bin/env python3
import json
import time
import requests
import os
import random
from datetime import datetime

SERVER_URL = "47.114.115.78:3001"
USERNAME = "admin"
PASSWORD = "temp2024"

queue_file = os.path.join(os.path.dirname(__file__), "queue.json")
config_file = os.path.join(os.path.dirname(__file__), "config.json")

config = {"interval": 5, "mock_data": True}

def load_config():
    global config
    if os.path.exists(config_file):
        try:
            with open(config_file) as f:
                config = {**config, **json.load(f)}
        except: pass

def save_config():
    with open(config_file, 'w') as f:
        json.dump(config, f)

def load_queue():
    if os.path.exists(queue_file):
        try:
            with open(queue_file) as f:
                return json.load(f)
        except: pass
    return []

def save_queue(queue):
    with open(queue_file, 'w') as f:
        json.dump(queue, f)

def login():
    while True:
        try:
            resp = requests.post(f"http://{SERVER_URL}/api/login", json={"username": USERNAME, "password": PASSWORD}, timeout=10)
            data = resp.json()
            if data.get("token"):
                return data["token"]
            raise Exception(data.get("error", "Login failed"))
        except Exception as e:
            print(f"Login failed: {e}, retrying in 10s...")
            time.sleep(10)

def upload_data(data, token):
    while True:
        try:
            resp = requests.post(f"http://{SERVER_URL}/api/upload", 
                                 json={"temps": data},
                                 headers={"Authorization": f"Bearer {token}"},
                                 timeout=10)
            if resp.status_code == 200:
                return resp.json()
            raise Exception(resp.text)
        except Exception as e:
            print(f"Upload failed: {e}, retrying in 10s...")
            time.sleep(10)

current_temp = 22.0
trend = 0.0

def generate_mock_temp():
    global current_temp, trend
    trend += (random.random() - 0.5) * 0.3
    trend = max(-0.8, min(0.8, trend))
    current_temp += trend + (random.random() - 0.5) * 0.2
    current_temp = max(15, min(35, current_temp))
    return {"temp": round(current_temp, 1), "timestamp": datetime.now().isoformat()}

def main():
    load_config()
    print(f"Starting temperature collector...")
    print(f"Server: {SERVER_URL}")
    print(f"Mode: {'Mock data' if config['mock_data'] else 'Real data'}")
    print(f"Interval: {config['interval']}s")

    token = login()
    print("Login successful")

    if config["mock_data"]:
        print("Running in mock data mode...")
        while True:
            temp_data = generate_mock_temp()
            try:
                upload_data([temp_data], token)
                print(f"Uploaded: {temp_data['temp']}°C at {temp_data['timestamp']}")
            except Exception as e:
                print(f"Upload failed, adding to queue: {e}")
                queue = load_queue()
                queue.append(temp_data)
                save_queue(queue)
            
            time.sleep(config["interval"])
    else:
        print("Waiting for data input...")
        for line in sys.stdin:
            temp = line.strip()
            if temp:
                try:
                    upload_data([{"temp": float(temp), "timestamp": datetime.now().isoformat()}], token)
                    print(f"Uploaded: {temp}")
                except Exception as e:
                    queue = load_queue()
                    queue.append({"temp": float(temp), "timestamp": datetime.now().isoformat()})
                    save_queue(queue)
                    print(f"Added to queue")

if __name__ == "__main__":
    main()