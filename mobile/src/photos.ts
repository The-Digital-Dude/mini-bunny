import * as ImagePicker from "expo-image-picker"
import { ImageManipulator, SaveFormat } from "expo-image-manipulator"

/** Phone photos are shrunk before sending, to save data and stay under the server's limit. */
async function shrink(asset: ImagePicker.ImagePickerAsset) {
  const work = ImageManipulator.manipulate(asset.uri)
  if (asset.width > 1600) work.resize({ width: 1600 })
  const image = await work.renderAsync()
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 })).uri
}

export async function takePhoto(): Promise<string[]> {
  const permission = await ImagePicker.requestCameraPermissionsAsync()
  if (!permission.granted) throw new Error("Allow camera access in your phone's settings to take photos.")
  const picked = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"] })
  return picked.canceled ? [] : Promise.all(picked.assets.map(shrink))
}

export async function choosePhotos(): Promise<string[]> {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: 6 })
  return picked.canceled ? [] : Promise.all(picked.assets.map(shrink))
}
